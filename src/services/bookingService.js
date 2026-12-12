import { DomainError } from '../domain/errors.js';
import { assertTransition } from '../domain/bookingStateMachine.js';
import { newId, referenceCode } from '../domain/ids.js';
import { calculateRefund } from '../domain/refundPolicy.js';
import { requireQuantity, requireText } from '../domain/validation.js';
import { systemClock } from '../lib/clock.js';

function asIso(value) {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

export function createBookingService(repository, paymentGateway, {
  clock = systemClock,
  bookingHoldMs = 10 * 60 * 1000,
  seatService,
} = {}) {
  if (!repository) throw new TypeError('A booking repository is required.');
  if (!paymentGateway || typeof paymentGateway.charge !== 'function') {
    throw new TypeError('A payment gateway with charge() is required.');
  }
  if (typeof paymentGateway.refund !== 'function') {
    throw new TypeError('A payment gateway with refund() is required.');
  }

  async function findOwnedBooking(reference, userId) {
    const booking = await repository.getBookingByReference(requireText(reference, 'reference'));
    if (!booking || booking.userId !== requireText(userId, 'userId')) {
      throw new DomainError('NOT_FOUND', 'Booking not found');
    }
    return booking;
  }

  async function releaseToWaitlist(tierId) {
    if (seatService) await seatService.offerFreedSeats(tierId);
  }

  return {
    async getBooking(reference, userId) {
      return findOwnedBooking(reference, userId);
    },

    async listBookings(userId) {
      return repository.listBookingsByUserId(requireText(userId, 'userId'));
    },

    async bookTickets(tierId, userId, quantity) {
      const tier = await repository.getTierById(requireText(tierId, 'tierId'));
      if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
      const event = await repository.getEventById(tier.eventId);
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
      if (event.status !== 'published') throw new DomainError('INVALID_STATE', 'Event is not published');

      const attendeeId = requireText(userId, 'userId');
      requireQuantity(quantity);
      const amountCents = tier.priceCents * quantity;
      if (!Number.isSafeInteger(amountCents)) {
        throw new DomainError('VALIDATION', 'Booking total exceeds the supported money range');
      }

      const reserved = await repository.reserveSeats(tier.id, quantity);
      if (!reserved) throw new DomainError('SOLD_OUT', 'Not enough seats available');

      let reference;
      do {
        reference = referenceCode();
      } while (await repository.getBookingByReference(reference));

      const now = clock.now();
      const booking = {
        id: newId(),
        reference,
        userId: attendeeId,
        tierId: tier.id,
        quantity,
        amountCents,
        refundCents: 0,
        status: 'pending',
        createdAt: now.toISOString(),
        expiresAt: asIso(now.getTime() + bookingHoldMs),
        cancelReason: null,
      };

      try {
        return await repository.saveBooking(booking);
      } catch (error) {
        await repository.releaseSeats(tier.id, quantity);
        throw error;
      }
    },

    async payBooking(reference, userId, options = {}) {
      const booking = await repository.getBookingByReference(requireText(reference, 'reference'));
      if (!booking) throw new DomainError('NOT_FOUND', 'Booking not found');
      const attendeeId = requireText(userId, 'userId');
      if (booking.userId !== attendeeId) {
        throw new DomainError('FORBIDDEN', 'You cannot pay for this booking');
      }
      if (booking.status === 'cancelled' && booking.cancelReason === 'expired') {
        throw new DomainError('BOOKING_EXPIRED', 'This booking hold has expired');
      }

      if (
        booking.status === 'pending'
        && booking.expiresAt
        && Date.parse(booking.expiresAt) <= clock.now().getTime()
      ) {
        const expired = await repository.expirePendingBooking(booking.reference, clock.now().toISOString());
        if (expired) await releaseToWaitlist(booking.tierId);
        throw new DomainError('BOOKING_EXPIRED', 'This booking hold has expired');
      }

      assertTransition(booking.status, 'paid');
      const result = await paymentGateway.charge({ decline: options.decline === true });
      if (!result?.success) throw new DomainError('PAYMENT_DECLINED', 'Payment was declined');

      booking.status = 'paid';
      await repository.saveBooking(booking);
      return booking;
    },

    async getCancellationQuote(reference, userId) {
      const booking = await findOwnedBooking(reference, userId);
      if (booking.status !== 'paid') {
        if (booking.status === 'pending') return { reference: booking.reference, refundCents: 0 };
        assertTransition(booking.status, 'refunded');
      }
      const tier = await repository.getTierById(booking.tierId);
      const event = tier ? await repository.getEventById(tier.eventId) : undefined;
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
      return {
        reference: booking.reference,
        refundCents: calculateRefund({
          amountCents: booking.amountCents,
          startsAt: event.startsAt,
          now: clock.now(),
        }),
      };
    },

    async cancelBooking(reference, userId) {
      const booking = await findOwnedBooking(reference, userId);
      const wasPaid = booking.status === 'paid';
      const nextStatus = wasPaid ? 'refunded' : 'cancelled';
      assertTransition(booking.status, nextStatus);

      let refundCents = 0;
      if (wasPaid) {
        const tier = await repository.getTierById(booking.tierId);
        const event = tier ? await repository.getEventById(tier.eventId) : undefined;
        if (!tier || !event) throw new DomainError('NOT_FOUND', 'Event not found');
        refundCents = calculateRefund({
          amountCents: booking.amountCents,
          startsAt: event.startsAt,
          now: clock.now(),
        });
      }

      if (wasPaid) {
        const refund = await paymentGateway.refund({
          reference: booking.reference,
          amountCents: refundCents,
        });
        if (!refund?.success) throw new DomainError('REFUND_FAILED', 'Refund could not be processed');
      }

      const updated = await repository.completeBookingCancellation(
        booking.reference,
        booking.status,
        nextStatus,
        refundCents,
        'attendee',
      );
      if (!updated) throw new DomainError('INVALID_TRANSITION', 'Booking was already changed');

      await releaseToWaitlist(booking.tierId);
      return updated;
    },
  };
}
