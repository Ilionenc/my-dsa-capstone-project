import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertTransition,
  canTransition,
} from '../src/domain/bookingStateMachine.js';

const allowedMoves = [
  ['pending', 'paid'],
  ['pending', 'cancelled'],
  ['paid', 'checked_in'],
  ['paid', 'refunded'],
  ['paid', 'cancelled'],
];

const illegalMoves = [
  ['pending', 'checked_in'],
  ['pending', 'refunded'],
  ['paid', 'pending'],
  ['cancelled', 'pending'],
  ['cancelled', 'paid'],
  ['cancelled', 'checked_in'],
  ['cancelled', 'refunded'],
  ['refunded', 'pending'],
  ['refunded', 'paid'],
  ['refunded', 'cancelled'],
  ['refunded', 'checked_in'],
  ['checked_in', 'pending'],
  ['checked_in', 'paid'],
  ['checked_in', 'cancelled'],
  ['checked_in', 'refunded'],
  ['unknown', 'paid'],
  ['pending', 'unknown'],
];

test('allows every specified booking transition', () => {
  for (const [from, to] of allowedMoves) {
    assert.equal(canTransition(from, to), true, `${from} -> ${to}`);
    assert.doesNotThrow(() => assertTransition(from, to));
  }
});

test('rejects every illegal booking transition', () => {
  for (const [from, to] of illegalMoves) {
    assert.equal(canTransition(from, to), false, `${from} -> ${to}`);

    assert.throws(
      () => assertTransition(from, to),
      (error) => error.code === 'INVALID_TRANSITION',
      `${from} -> ${to} should throw INVALID_TRANSITION`,
    );
  }
});