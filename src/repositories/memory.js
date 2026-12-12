export function createMemoryRepository() {
  const events = new Map();
  const tiers = new Map();
  const bookings = new Map();
  const bookingsByReference = new Map();
  const users = new Map();
  const usersByEmail = new Map();
  const waitlistEntries = new Map();

  function activeEntry(tierId, userId) {
    return [...waitlistEntries.values()].find((entry) =>
      entry.tierId === tierId
      && entry.userId === userId
      && ['waiting', 'offered'].includes(entry.status));
  }

  function releaseOneSeat(entry) {
    const tier = tiers.get(entry.tierId);
    if (!tier || tier.sold < entry.quantity) {
      throw new Error('Tier inventory is inconsistent.');
    }
    tier.sold -= entry.quantity;
  }

  return {
    async saveUser(user) {
      const existing = usersByEmail.get(user.email);
      if (existing && existing.id !== user.id) {
        throw new Error('A user with that email already exists.');
      }
      users.set(user.id, user);
      usersByEmail.set(user.email, user);
      return user;
    },
    async getUserByEmail(email) { return usersByEmail.get(email); },
    async getUserById(id) { return users.get(id); },

    async saveEvent(event) { events.set(event.id, event); return event; },
    async getEventById(id) { return events.get(id); },
    async listEvents() { return [...events.values()]; },

    async reserveSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold + quantity > tier.capacity) return false;
      tier.sold += quantity;
      return true;
    },
    async releaseSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold < quantity) return false;
      tier.sold -= quantity;
      return true;
    },
    async saveTier(tier) { tiers.set(tier.id, tier); return tier; },
    async getTierById(id) { return tiers.get(id); },
    async listTiersByEventId(eventId) {
      return [...tiers.values()].filter((tier) => tier.eventId === eventId);
    },

    async saveBooking(booking) {
      bookings.set(booking.id, booking);
      bookingsByReference.set(booking.reference, booking);
      return booking;
    },
    async getBookingById(id) { return bookings.get(id); },
    async getBookingByReference(reference) { return bookingsByReference.get(reference); },
    async checkInPaidBooking(reference, eventId, checkedInAt) {
      const booking = bookingsByReference.get(reference);
      const tier = booking && tiers.get(booking.tierId);
      if (!booking || booking.status !== 'paid' || tier?.eventId !== eventId) return undefined;
      booking.status = 'checked_in';
      booking.checkedInAt = checkedInAt;
      return booking;
    },
    async listBookings() { return [...bookings.values()]; },
    async listBookingsByUserId(userId) {
      return [...bookings.values()].filter((booking) => booking.userId === userId);
    },
    async completeBookingCancellation(reference, expectedStatus, nextStatus, refundCents, reason) {
      const booking = bookingsByReference.get(reference);
      if (!booking || booking.status !== expectedStatus) return false;
      const tier = tiers.get(booking.tierId);
      if (!tier || tier.sold < booking.quantity) return false;
      tier.sold -= booking.quantity;
      booking.status = nextStatus;
      booking.refundCents = refundCents;
      booking.cancelReason = reason;
      return booking;
    },
    async listExpiredPendingBookings(now) {
      return [...bookings.values()].filter((booking) =>
        booking.status === 'pending'
        && booking.expiresAt
        && Date.parse(booking.expiresAt) <= Date.parse(now));
    },
    async expirePendingBooking(reference, now) {
      const booking = bookingsByReference.get(reference);
      if (
        !booking || booking.status !== 'pending' || !booking.expiresAt
        || Date.parse(booking.expiresAt) > Date.parse(now)
      ) return false;
      const tier = tiers.get(booking.tierId);
      if (!tier || tier.sold < booking.quantity) return false;
      tier.sold -= booking.quantity;
      booking.status = 'cancelled';
      booking.cancelReason = 'expired';
      return booking;
    },

    async hasActiveWaitlistEntry(tierId, userId) {
      return Boolean(activeEntry(tierId, userId));
    },
    async saveWaitlistEntry(entry) {
      if (activeEntry(entry.tierId, entry.userId)) return false;
      waitlistEntries.set(entry.id, entry);
      return entry;
    },
    async getWaitlistEntryById(id) { return waitlistEntries.get(id); },
    async listExpiredWaitlistOffers(now) {
      return [...waitlistEntries.values()].filter((entry) =>
        entry.status === 'offered'
        && Date.parse(entry.offerExpiresAt) <= Date.parse(now));
    },
    async listWaitlistOffersByUserId(userId) {
      return [...waitlistEntries.values()].filter((entry) =>
        entry.userId === userId && entry.status === 'offered');
    },
    async offerNextWaitlistEntry(tierId, now, offerExpiresAt) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold >= tier.capacity) return undefined;
      const next = [...waitlistEntries.values()]
        .filter((entry) => entry.tierId === tierId && entry.status === 'waiting')
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
          || a.id.localeCompare(b.id))[0];
      if (!next) return undefined;
      tier.sold += next.quantity;
      next.status = 'offered';
      next.offerExpiresAt = offerExpiresAt;
      next.offeredAt = now;
      return next;
    },
    async expireWaitlistOffer(id, now) {
      const entry = waitlistEntries.get(id);
      if (
        !entry || entry.status !== 'offered'
        || Date.parse(entry.offerExpiresAt) > Date.parse(now)
      ) return false;
      releaseOneSeat(entry);
      entry.status = 'expired';
      return entry;
    },
    async acceptWaitlistOffer(id, userId, booking, now) {
      const entry = waitlistEntries.get(id);
      if (
        !entry || entry.status !== 'offered' || entry.userId !== userId
        || Date.parse(entry.offerExpiresAt) <= Date.parse(now)
      ) return false;
      entry.status = 'accepted';
      await this.saveBooking(booking);
      return booking;
    },
  };
}
