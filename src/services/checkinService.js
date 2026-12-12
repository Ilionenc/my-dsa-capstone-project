import { DomainError } from '../domain/errors.js';
import { requireText } from '../domain/validation.js';
import { systemClock } from '../lib/clock.js';
import { signTicketToken, verifyTicketToken } from '../lib/ticketToken.js';

export function createCheckinService(repository, { clock = systemClock, secret } = {}) {
  if (!repository) throw new TypeError('A check-in repository is required.');
  const ticketSecret = secret ?? process.env.TICKET_TOKEN_SECRET;
  if (typeof ticketSecret !== 'string' || ticketSecret.length < 32) {
    throw new Error('Set TICKET_TOKEN_SECRET to a value of at least 32 characters.');
  }
  if (ticketSecret === process.env.JWT_SECRET) {
    throw new Error('TICKET_TOKEN_SECRET must be different from JWT_SECRET.');
  }

  return {
    async issueTicketCode(reference, userId) {
      const booking = await repository.getBookingByReference(requireText(reference, 'reference'));
      if (!booking || booking.userId !== requireText(userId, 'userId')) {
        throw new DomainError('NOT_FOUND', 'Booking not found');
      }
      if (!['paid', 'checked_in'].includes(booking.status)) {
        throw new DomainError('INVALID_STATE', 'Only paid bookings have a ticket code.');
      }
      return { reference: booking.reference, ticketCode: signTicketToken(booking.reference, { now: clock.now().getTime(), secret: ticketSecret }) };
    },

    async checkIn(ticketCode, eventId) {
      const token = verifyTicketToken(ticketCode, { secret: ticketSecret });
      const cleanEventId = requireText(eventId, 'eventId');
      const checkedInAt = clock.now().toISOString();
      const admitted = await repository.checkInPaidBooking(token.reference, cleanEventId, checkedInAt);
      if (admitted) return { status: 'checked_in', reference: admitted.reference, checkedInAt };

      const booking = await repository.getBookingByReference(token.reference);
      if (!booking) throw new DomainError('INVALID', 'Ticket code is invalid.');
      const tier = await repository.getTierById(booking.tierId);
      if (!tier || tier.eventId !== cleanEventId) {
        throw new DomainError('WRONG_EVENT', 'This ticket is for a different event.');
      }
      if (booking.status === 'checked_in') {
        throw new DomainError('DUPLICATE_SCAN', 'This ticket was already used.', { firstUsedAt: booking.checkedInAt });
      }
      if (!['paid'].includes(booking.status)) {
        throw new DomainError('INVALID_STATE', 'This booking is cancelled, refunded, or unpaid.');
      }
      throw new DomainError('INVALID_STATE', 'This ticket cannot be checked in.');
    },
  };
}
