import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const TIMEOUT_MS = 8000;

// The server calls an address typed by a stranger, so it must never reach
// this machine or a private network. These are the ranges it refuses.
const privateRanges = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3],
].forEach(([address, prefix]) => privateRanges.addSubnet(address, prefix, 'ipv4'));
[
  ['::', 96], ['64:ff9b::', 96], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
].forEach(([address, prefix]) => privateRanges.addSubnet(address, prefix, 'ipv6'));

export function isPrivateAddress(address) {
  // ::ffff:127.0.0.1 is an IPv4 address written as IPv6, so it is refused too.
  if (address.toLowerCase().startsWith('::ffff:')) return true;
  return privateRanges.check(address, net.isIPv6(address) ? 'ipv6' : 'ipv4');
}

// Checking inside the lookup means the address we approve is the one we connect to.
function publicOnlyLookup(hostname, options, callback) {
  dns.lookup(hostname, options, (error, result, family) => {
    if (error) return callback(error);
    const addresses = Array.isArray(result) ? result.map((item) => item.address) : [result];
    if (addresses.some(isPrivateAddress)) return callback(new Error('PRIVATE_ADDRESS'));
    callback(null, result, family);
  });
}

function requestStatus(url, allowPrivate) {
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.get(
      url,
      { lookup: allowPrivate ? undefined : publicOnlyLookup, signal: AbortSignal.timeout(TIMEOUT_MS) },
      (response) => {
        resolve(response.statusCode);
        response.destroy(); // Only the status matters, so the body is never read.
      }
    );
    request.on('error', reject);
  });
}

// allowPrivate exists only so tests can call a local server.
export async function checkHealth(address, { allowPrivate = false } = {}) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return { passed: false, detail: 'That is not a valid address. Include https:// at the start.' };
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    return { passed: false, detail: 'The address must start with http:// or https://.' };
  }

  const host = url.hostname.replace(/^\[|\]$/g, '');
  const privateMessage = 'Private and local addresses are not allowed. Use a public address.';
  if (!allowPrivate && net.isIP(host) && isPrivateAddress(host)) {
    return { passed: false, detail: privateMessage };
  }

  const startedAt = Date.now();
  try {
    const status = await requestStatus(url, allowPrivate);
    const time = Date.now() - startedAt;
    const passed = status >= 200 && status < 300;
    return {
      passed,
      detail: `${url.host} answered with status ${status} in ${time} ms.${passed ? '' : ' A 2xx status is needed.'}`,
    };
  } catch (error) {
    if (error.message === 'PRIVATE_ADDRESS') return { passed: false, detail: privateMessage };
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      return { passed: false, detail: `${url.host} did not answer within ${TIMEOUT_MS / 1000} seconds.` };
    }
    return { passed: false, detail: `${url.host} could not be reached.` };
  }
}
