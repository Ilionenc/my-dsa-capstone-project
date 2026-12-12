import { DomainError } from '../domain/errors.js';
import { newId, referenceCode } from '../domain/ids.js';
import { requireText } from '../domain/validation.js';
import { systemClock } from '../lib/clock.js';

function iso(value) {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

export function createWaitlistService(repository, seatService, {
  clock = systemClock,
  offerDurationMs = 5 * 60 * 1000,
  bookingHoldMs = 10 * 60 * 1000,
} = {}) {
  if (!repository || !seatService) throw new TypeError('Repository and seat service are required.');

  async function expireOneOffer(entry, now) {
    const expired = await repository.expireWaitlistOffer(entry.id, now);
    if (!expired) return false;
    await seatService.offerFreedSeats(expired.tierId);
    return true;
  }

  return {
    async join(tierId, userId) {
      const cleanTierId = requireText(tierId, 'tierId');
      const cleanUserId = requireText(userId, 'userId');
      const tier = await repository.getTierById(cleanTierId);
      if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
      if (tier.sold < tier.capacity) {
        throw new DomainError('NOT_SOLD_OUT', 'This tier still has seats available');
      }
      if (await repository.hasActiveWaitlistEntry(cleanTierId, cleanUserId)) {
        throw new DomainError('ALREADY_ON_WAITLIST', 'You are already on this tier waitlist');
      }

      const entry = {
        id: newId(),
        tierId: cleanTierId,
        userId: cleanUserId,
        quantity: 1,
        status: 'waiting',
        createdAt: iso(clock.now()),
      };
      const saved = await repository.saveWaitlistEntry(entry);
      if (!saved) throw new DomainError('ALREADY_ON_WAITLIST', 'You are already on this tier waitlist');
      return { id: entry.id, tierId: entry.tierId, status: entry.status };
    },

    async listOffers(userId) {
      const cleanUserId = requireText(userId, 'userId');
      const now = iso(clock.now());
      const expired = await repository.listExpiredWaitlistOffers(now);
      for (const entry of expired) await expireOneOffer(entry, now);

      const offers = await repository.listWaitlistOffersByUserId(cleanUserId);
      return Promise.all(offers.map(async (offer) => {
        const tier = await repository.getTierById(offer.tierId);
        const event = tier ? await repository.getEventById(tier.eventId) : undefined;
        return {
          id: offer.id,
          tierId: offer.tierId,
          tierName: tier?.name ?? 'Ticket tier',
          eventTitle: event?.title ?? 'Event',
          quantity: offer.quantity,
          offeredAt: offer.offeredAt,
          expiresAt: offer.offerExpiresAt,
        };
      }));
    },

    async acceptOffer(offerId, userId) {
      const cleanOfferId = requireText(offerId, 'offerId');
      const cleanUserId = requireText(userId, 'userId');
      const entry = await repository.getWaitlistEntryById(cleanOfferId);
      if (!entry || entry.userId !== cleanUserId) {
        throw new DomainError('NOT_FOUND', 'Waitlist offer not found');
      }

      const now = clock.now();
      const nowIso = iso(now);
      if (entry.status !== 'offered') {
        throw new DomainError('OFFER_EXPIRED', 'This waitlist offer is no longer available');
      }
      if (Date.parse(entry.offerExpiresAt) <= now.getTime()) {
        await expireOneOffer(entry, nowIso);
        throw new DomainError('OFFER_EXPIRED', 'This waitlist offer has expired');
      }

      const tier = await repository.getTierById(entry.tierId);
      if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');

      let reference;
      do {
        reference = referenceCode();
      } while (await repository.getBookingByReference(reference));

      const booking = {
        id: newId(),
        reference,
        userId: cleanUserId,
        tierId: tier.id,
        quantity: entry.quantity,
        amountCents: tier.priceCents * entry.quantity,
        refundCents: 0,
        status: 'pending',
        createdAt: nowIso,
        expiresAt: iso(now.getTime() + bookingHoldMs),
        cancelReason: null,
      };

      const accepted = await repository.acceptWaitlistOffer(
        cleanOfferId,
        cleanUserId,
        booking,
        nowIso,
      );
      if (accepted) return accepted;

      const current = await repository.getWaitlistEntryById(cleanOfferId);
      if (current?.status === 'offered' && Date.parse(current.offerExpiresAt) <= clock.now().getTime()) {
        await expireOneOffer(current, iso(clock.now()));
        throw new DomainError('OFFER_EXPIRED', 'This waitlist offer has expired');
      }
      throw new DomainError('OFFER_EXPIRED', 'This waitlist offer is no longer available');
    },

    async expireOffers() {
      const now = iso(clock.now());
      const expired = await repository.listExpiredWaitlistOffers(now);
      let count = 0;
      for (const entry of expired) {
        if (await expireOneOffer(entry, now)) count += 1;
      }
      return count;
    },
  };
}
