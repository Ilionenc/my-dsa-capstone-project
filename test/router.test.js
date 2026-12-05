
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/http/router.js';

test('matches a route by method and exact path', () => {
  const router = createRouter();
  const handler = () => {};

  router.add('GET', '/health', handler);

  assert.deepEqual(router.match('GET', '/health'), {
    handler,
    params: {},
  });
});

test('matches a route with named path parameters', () => {
  const router = createRouter();
  const handler = () => {};

  router.add('GET', '/bookings/:reference', handler);

  assert.deepEqual(
    router.match('GET', '/bookings/ABC123'),
    {
      handler,
      params: { reference: 'ABC123' },
    },
  );
});

test('does not match a different method or path', () => {
  const router = createRouter();
  router.add('GET', '/health', () => {});

  assert.equal(router.match('POST', '/health'), null);
  assert.equal(router.match('GET', '/missing'), null);
});




