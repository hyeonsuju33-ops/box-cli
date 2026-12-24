import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { test } from 'node:test';

const script = join(import.meta.dirname, '../check-publisher.sh');

async function check(status, body) {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ method: req.method, url: req.url, auth: req.headers.authorization });
    const id = req.url.startsWith('/id-token');
    res.writeHead(id ? 200 : status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(id ? { value: 'id-token-value' } : body));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const child = spawn('bash', [script], {
      env: {
        PATH: process.env.PATH,
        NPM_REGISTRY: origin,
        ACTIONS_ID_TOKEN_REQUEST_URL: `${origin}/id-token?v=1`,
        ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'request-token',
        GITHUB_REPOSITORY: 'xenobox-dev/box-cli',
        GITHUB_WORKFLOW_REF: 'xenobox-dev/box-cli/.github/workflows/publish-npm.yml@refs/heads/main',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const [code] = await once(child, 'close');
    return { code, out, requests };
  } finally {
    server.close();
  }
}

test('an accepted workflow passes, asks only for a token and never prints one', async () => {
  const r = await check(201, { token: 'npm-publish-token' });
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(r.requests, [
    { method: 'GET', url: '/id-token?v=1&audience=npm:registry.npmjs.org', auth: 'Bearer request-token' },
    { method: 'POST', url: '/-/npm/v1/oidc/token/exchange/package/@xenoci%2fbox', auth: 'Bearer id-token-value' },
  ]);
  assert.doesNotMatch(r.out, /npm-publish-token|id-token-value/);
});

test('a refused workflow ends with 3 and names the values npm needs', async () => {
  const r = await check(404, { message: 'OIDC token exchange error - package not found' });
  assert.equal(r.code, 3, r.out);
  for (const value of ['OIDC token exchange error - package not found', 'user: xenobox-dev\n', 'Repository: box-cli\n', 'filename: publish-npm.yml\n']) assert.ok(r.out.includes(value), r.out);
});

test('an npm outage ends with 1, not as a refusal', async () => {
  const r = await check(501, {});
  assert.equal(r.code, 1, r.out);
});
