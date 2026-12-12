import { systemClock } from '../lib/clock.js';

export function createMaintenanceJob({
  repository,
  seatService,
  waitlistService,
  clock = systemClock,
} = {}) {
  if (!repository || !seatService || !waitlistService) {
    throw new TypeError('Repository, seat service, and waitlist service are required.');
  }

  return {
    async run() {
      const now = clock.now().toISOString();
      const due = await repository.listExpiredPendingBookings(now);
      let expiredBookings = 0;

      for (const booking of due) {
        const expired = await repository.expirePendingBooking(booking.reference, now);
        if (!expired) continue;
        expiredBookings += 1;
        await seatService.offerFreedSeats(booking.tierId);
      }

      const expiredOffers = await waitlistService.expireOffers();
      return { expiredBookings, expiredOffers };
    },
  };
}
