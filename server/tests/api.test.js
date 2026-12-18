import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

let database;

// The first run downloads MongoDB, so it gets a long time limit.
beforeAll(async () => {
  database = await MongoMemoryServer.create();
  await connectDatabase(database.getUri());
}, 300000);

afterAll(async () => {
  await disconnectDatabase();
  await database?.stop();
});

const project = { name: 'Test app', technologies: ['React'], environment: 'Production' };
const note = { answer: 'done', note: 'Checked by the test suite' };
const answers = {
  tests: note,
  environment: note,
  backup: { ...note, date: new Date().toISOString().slice(0, 10) },
  rollback: note,
  health: { answer: 'not_applicable' },
  logging: note,
  dependencies: { answer: 'not_applicable' },
  configuration: note,
};

const createProject = async () => (await request(app).post('/api/projects').send(project)).body;
const assess = (projectId, changes = {}) =>
  request(app).post('/api/assessments').send({ projectId, answers: { ...answers, ...changes } });

describe('projects', () => {
  it('creates, reads and updates a project', async () => {
    const created = await request(app).post('/api/projects').send(project);
    expect(created.status).toBe(201);
    const url = `/api/projects/${created.body._id}`;
    expect((await request(app).get(url)).body.name).toBe('Test app');
    const updated = await request(app).put(url).send({ ...project, name: 'Renamed' });
    expect(updated.body.name).toBe('Renamed');
  });

  it('explains which fields are wrong', async () => {
    const response = await request(app).post('/api/projects').send({ name: ' ', environment: 'Moon' });
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.fields).sort()).toEqual(['environment', 'name']);
  });

  it('answers 400 for a bad ID and 404 for an unknown one', async () => {
    expect((await request(app).get('/api/projects/nope')).status).toBe(400);
    expect((await request(app).get('/api/projects/64b000000000000000000000')).status).toBe(404);
  });
});

describe('assessments', () => {
  it('calculates the score on the server', async () => {
    const { _id } = await createProject();
    const response = await assess(_id, { rollback: { answer: 'not_done' } });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ readinessScore: 81, status: 'Blocked', verifiedPercent: 0 });
  });

  it('asks for proof', async () => {
    const { _id } = await createProject();
    const response = await assess(_id, { tests: { answer: 'done' }, rollback: { answer: 'not_applicable' } });
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.fields).sort()).toEqual(['rollback', 'tests']);
  });

  it('shows the latest assessment on the dashboard', async () => {
    const { _id } = await createProject();
    await assess(_id, { logging: { answer: 'not_done' } });
    await assess(_id);
    const { body } = await request(app).get('/api/dashboard');
    expect(body.projects.find((item) => item._id === _id).latestAssessment.readinessScore).toBe(100);
  });
});
