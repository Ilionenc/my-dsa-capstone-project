import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createApp } from '../src/http/app.js';

test('GET /health returns JSON status ok over HTTP', async (t) => {
  const server = createServer(createApp());

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => {
    server.close();
  });

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('unknown API path returns a JSON 404', async (t) => {
  const server = createServer(createApp());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => server.close());

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/missing`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: { code: 'NOT_FOUND', message: 'API route not found.' },
  });
});

test('malformed JSON returns a JSON 400 error', async (t) => {
  const server = createServer(createApp());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => server.close());

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/example`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{invalid json',
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: { code: 'BAD_JSON', message: 'Request body must be valid JSON.' },
  });
});

test('does not serve a path that tries to escape public', async (t) => {
  const server = createServer(createApp());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => server.close());

  const address = server.address();
  const response = await fetch(
    `http://127.0.0.1:${address.port}/../package.json`,
  );

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: { code: 'NOT_FOUND', message: 'File not found.' },
  });
});