import { DomainError } from './errors.js';

const transitions = {
  pending: ['paid', 'cancelled'],
  paid: ['checked_in', 'refunded', 'cancelled'],
  cancelled: [],
  refunded: [],
  checked_in: [],
};

export function canTransition(from, to) {
  return transitions[from]?.includes(to) ?? false;
}

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new DomainError(
  'INVALID_TRANSITION',
  `Cannot transition booking from "${from}" to "${to}".`,
    );
  }
}