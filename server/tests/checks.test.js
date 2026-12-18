import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkDependencies, readPackages } from '../src/services/checks/dependencies.js';
import { checkHealth, isPrivateAddress } from '../src/services/checks/health.js';
import { checkBackupDate } from '../src/services/responses.js';

describe('health check', () => {
  let server;
  let base;
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/ok') res.writeHead(200);
      else if (req.url === '/moved') res.writeHead(302, { Location: '/ok' });
      else res.writeHead(503);
      res.end('body');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => server.close());

  it('passes on a 2xx status', async () => {
    expect((await checkHealth(`${base}/ok`, { allowPrivate: true })).passed).toBe(true);
  });

  it.each(['/down', '/moved'])('fails on %s', async (path) => {
    const result = await checkHealth(base + path, { allowPrivate: true });
    expect(result.passed).toBe(false);
    expect(result.detail).toContain('A 2xx status is needed');
  });

  it.each([
    'http://127.0.0.1/',
    'http://localhost/',
    'http://2130706433/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://169.254.169.254/',
    'http://192.168.1.1/',
  ])('refuses the private address %s', async (address) => {
    const result = await checkHealth(address);
    expect(result.passed).toBe(false);
    expect(result.detail).toContain('Private and local');
  });

  it.each(['not an address', 'file:///etc/passwd'])('refuses %s', async (address) => {
    expect((await checkHealth(address)).passed).toBe(false);
  });

  it('accepts public addresses', () => {
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
    expect(isPrivateAddress('2606:4700:4700::1111')).toBe(false);
  });
});

describe('dependency check', () => {
  const text = JSON.stringify({ dependencies: { express: '^4.18.2', lodash: '4.17.15', local: 'file:../local' } });
  const answer = (results) => async () => ({ ok: true, json: async () => ({ results }) });

  it('reads simple versions and reports the ones it skipped', () => {
    expect(readPackages(JSON.parse(text))).toEqual({
      packages: [{ name: 'express', version: '4.18.2' }, { name: 'lodash', version: '4.17.15' }],
      skipped: ['local'],
    });
  });

  it('passes when nothing is vulnerable', async () => {
    const result = await checkDependencies(text, { fetchFn: answer([{}, {}]) });
    expect(result.passed).toBe(true);
    expect(result.detail).toContain('Not scanned: local');
  });

  it('names vulnerable packages', async () => {
    const result = await checkDependencies(text, { fetchFn: answer([{}, { vulns: [{ id: 'X' }] }]) });
    expect(result.passed).toBe(false);
    expect(result.detail).toContain('lodash 4.17.15');
  });

  it('does not pass when the database is unreachable', async () => {
    const offline = async () => {
      throw new Error('offline');
    };
    const result = await checkDependencies(text, { fetchFn: offline });
    expect(result.passed).toBe(false);
    expect(result.detail).toContain('could not be reached');
  });

  it.each(['{oops', 'null', '[]', '{}'])('does not pass for %s', async (bad) => {
    expect((await checkDependencies(bad)).passed).toBe(false);
  });
});

describe('backup date', () => {
  const now = new Date('2026-06-15T12:00:00Z');

  it.each([
    ['2026-06-15', true],
    ['2026-06-08', true],
    ['2026-06-07', false],
    ['2026-07-01', false],
    ['soon', false],
  ])('%s counts: %s', (date, passed) => {
    expect(checkBackupDate(date, now).passed).toBe(passed);
  });
});
