import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createApp } from '../src/http/app.js';
import { createRateLimiter } from '../src/lib/rateLimit.js';

test('security headers are set on JSON responses and login attempts are limited by IP', async (t) => {
  const app = createApp({
    authService: { async login() { const error = new Error('bad credentials'); error.code = 'INVALID_CREDENTIALS'; throw error; } },
    loginRateLimit: createRateLimiter({ limit: 2, windowMs: 60_000 }),
  });
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/auth/login`;
  const send = () => fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@b.c', password: 'bad' }),
  });
  const first = await send();
  assert.equal(first.status, 401);
  assert.match(first.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(first.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(first.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal((await send()).status, 401);
  const blocked = await send();
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error.code, 'RATE_LIMITED');
});

test('check-in attempts are rate limited before authentication', async (t) => {
  const app = createApp({ checkinRateLimit: createRateLimiter({ limit: 1, windowMs: 60_000 }) });
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/checkin`;
  const send = () => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal((await send()).status, 401);
  const blocked = await send();
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error.code, 'RATE_LIMITED');
});
