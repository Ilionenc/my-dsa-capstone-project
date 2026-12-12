import { DomainError } from './errors.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function timestamp(value, field) {
  const result = value instanceof Date ? value.getTime() : (typeof value === 'number' ? value : Date.parse(value));
  if (!Number.isFinite(result)) {
    throw new DomainError('VALIDATION', `${field} must be a valid date`);
  }
  return result;
}

export function calculateRefund({ amountCents, startsAt, now }) {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
    throw new DomainError('VALIDATION', 'amountCents must be whole non-negative cents');
  }

  const start = timestamp(startsAt, 'startsAt');
  const current = timestamp(now, 'now');
  const remaining = start - current;

  if (remaining <= 0) {
    throw new DomainError('EVENT_STARTED', 'The event has already started');
  }
  if (remaining >= 7 * DAY_MS) return amountCents;
  if (remaining >= 2 * DAY_MS) return Math.floor(amountCents / 2);
  return 0;
}
