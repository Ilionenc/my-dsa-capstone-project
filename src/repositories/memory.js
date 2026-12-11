export function createMemoryRepository() {
  const events = new Map();
  const tiers = new Map();
  const bookings = new Map();
  const bookingsByReference = new Map();
  const users = new Map();
  const usersByEmail = new Map();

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

  async getUserByEmail(email) {
    return usersByEmail.get(email);
  },

  async getUserById(id) {
    return users.get(id);
  },

    async saveEvent(event) {
      events.set(event.id, event);
      return event;
    },

    async getEventById(id) {
      return events.get(id);
    },

    async listEvents() {
      return [...events.values()];
    },

  async reserveSeats(tierId, quantity) {
  const tier = tiers.get(tierId);
  if (!tier || tier.sold + quantity > tier.capacity) return false;

  tier.sold += quantity;
  return true;
  },

    async saveTier(tier) {
      tiers.set(tier.id, tier);
      return tier;
    },

    async getTierById(id) {
      return tiers.get(id);
    },

    async listTiersByEventId(eventId) {
      return [...tiers.values()].filter((tier) => tier.eventId === eventId);
    },

    async saveBooking(booking) {
      bookings.set(booking.id, booking);
      bookingsByReference.set(booking.reference, booking);
      return booking;
    },

    async getBookingById(id) {
      return bookings.get(id);
    },

    async getBookingByReference(reference) {
      return bookingsByReference.get(reference);
    },

    async listBookings() {
      return [...bookings.values()];
    },

    async listBookingsByUserId(userId) {
    return [...bookings.values()].filter((booking) => booking.userId === userId);
},

  };
}