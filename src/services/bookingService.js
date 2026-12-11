import { DomainError } from '../domain/errors.js';
import { assertTransition } from '../domain/bookingStateMachine.js';
import { newId, referenceCode } from '../domain/ids.js';
import {
  assertSeatsAvailable,
  requireQuantity,
  requireText,
} from '../domain/validation.js';

export function createBookingService(repository, paymentGateway) {
  if (!repository) throw new TypeError('A booking repository is required.');
  if (!paymentGateway || typeof paymentGateway.charge !== 'function') {
    throw new TypeError('A payment gateway with charge() is required.');
  }

  return {
    async getBooking(reference, userId) {
  const booking = await repository.getBookingByReference(
    requireText(reference, 'reference'),
  );

  const attendeeId = requireText(userId, 'userId');

  if (!booking || booking.userId !== attendeeId) {
    throw new DomainError('NOT_FOUND', 'Booking not found');
  }

  return booking;
},

async listBookings(userId) {
  const attendeeId = requireText(userId, 'userId');
  return repository.listBookingsByUserId(attendeeId);
},
    async bookTickets(tierId, userId, quantity) {
      const tier = await repository.getTierById(requireText(tierId, 'tierId'));
      if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');

      const event = await repository.getEventById(tier.eventId);
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
      if (event.status !== 'published') {
        throw new DomainError('INVALID_STATE', 'Event is not published');
      }

      const attendeeId = requireText(userId, 'userId');
      requireQuantity(quantity);

        const reserved = await repository.reserveSeats(tier.id, quantity);
        if (!reserved) {
          throw new DomainError('SOLD_OUT', 'Not enough seats available');
        }

      const amountCents = tier.priceCents * quantity;
      if (!Number.isSafeInteger(amountCents)) {
        throw new DomainError(
          'VALIDATION',
          'Booking total exceeds the supported money range',
        );
      }

      let reference;
      do {
        reference = referenceCode();
      } while (await repository.getBookingByReference(reference));

      const booking = {
        id: newId(),
        reference,
        userId: attendeeId,
        tierId: tier.id,
        quantity,
        amountCents,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      
     
      return repository.saveBooking(booking);
    },

    async payBooking(reference, userId, options = {}) {
      const booking = await repository.getBookingByReference(
        requireText(reference, 'reference'),
      );
      if (!booking) throw new DomainError('NOT_FOUND', 'Booking not found');

      const attendeeId = requireText(userId, 'userId');
      if (booking.userId !== attendeeId) {
        throw new DomainError('FORBIDDEN', 'You cannot pay for this booking');
      }

      assertTransition(booking.status, 'paid');

      const result = await paymentGateway.charge({
        decline: options.decline === true,
      });

      if (!result?.success) {
        throw new DomainError('PAYMENT_DECLINED', 'Payment was declined');
      }

      booking.status = 'paid';
      await repository.saveBooking(booking);
      return booking;
    },

    async cancelBooking(reference, userId) {
      const booking = await repository.getBookingByReference(
        requireText(reference, 'reference'),
      );
      if (!booking) throw new DomainError('NOT_FOUND', 'Booking not found');

      const attendeeId = requireText(userId, 'userId');
      if (booking.userId !== attendeeId) {
        throw new DomainError('NOT_FOUND', 'Booking not found');
      }

      assertTransition(booking.status, 'cancelled');

      const tier = await repository.getTierById(booking.tierId);
      if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');

      if (tier.sold < booking.quantity) {
        throw new DomainError('INVALID_STATE', 'Tier inventory is inconsistent');
      }

      tier.sold -= booking.quantity;
      booking.status = 'cancelled';
      await repository.saveTier(tier);
      return repository.saveBooking(booking);
    },
  };
}