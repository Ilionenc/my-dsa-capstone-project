import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRefund } from '../src/domain/refundPolicy.js';

const day = 24 * 60 * 60 * 1000;
const now = new Date('2027-01-01T00:00:00.000Z');
const quote = (millisecondsBeforeStart, amountCents = 101) => calculateRefund({
  amountCents,
  startsAt: new Date(now.getTime() + millisecondsBeforeStart),
  now,
});

test('refund policy assigns exact 7 day boundary to full refund', () => {
  assert.equal(quote(7 * day), 101);
});

test('refund policy assigns 6 days 23 hours to half refund and floors cents', () => {
  assert.equal(quote(7 * day - 60 * 60 * 1000), 50);
});

test('refund policy assigns exact 2 day boundary to half refund', () => {
  assert.equal(quote(2 * day), 50);
});

test('refund policy assigns 1 day 23 hours to no refund', () => {
  assert.equal(quote(2 * day - 60 * 60 * 1000), 0);
});

test('refund policy rejects an event that has started', () => {
  assert.throws(() => quote(0), { code: 'EVENT_STARTED' });
});
