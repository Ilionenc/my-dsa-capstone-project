import { systemClock } from '../lib/clock.js';

function iso(value) {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

export function createSeatService(repository, {
  clock = systemClock,
  offerDurationMs = 5 * 60 * 1000,
} = {}) {
  if (!repository) throw new TypeError('A seat repository is required.');
  if (!Number.isSafeInteger(offerDurationMs) || offerDurationMs < 1) {
    throw new TypeError('Offer duration must be positive whole milliseconds.');
  }

  return {
    async offerFreedSeats(tierId) {
      const offered = [];
      const now = clock.now();
      const offeredAt = iso(now);
      const offerExpiresAt = iso(now.getTime() + offerDurationMs);

      while (true) {
        const tier = await repository.getTierById(tierId);
        if (!tier || tier.sold >= tier.capacity) break;
        const entry = await repository.offerNextWaitlistEntry(
          tierId,
          offeredAt,
          offerExpiresAt,
        );
        if (!entry) break;
        offered.push(entry);
      }
      return offered;
    },
  };
}
