import { mockEvents } from './mockData.js';

const bookings = new Map();
let nextReference = 1;

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function copyEvent(event) {
  return {
    ...event,
    tiers: event.tiers.map((tier) => ({ ...tier })),
  };
}

export async function listEvents(criteria = {}) {
  const q = (criteria.q ?? '').trim().toLowerCase();
  const city = (criteria.city ?? '').trim().toLowerCase();
  const maxPriceCents = criteria.maxPriceCents;
  const onlyAvailable = criteria.onlyAvailable === true;
  const sort = criteria.sort ?? 'date';

  let events = mockEvents
    .filter((event) => event.status === 'published')
    .map((event) => ({
      id: event.id,
      title: event.title,
      city: event.city,
      venue: event.venue,
      startsAt: event.startsAt,
      status: event.status,
      tierCount: event.tiers.length,
      minPriceCents: event.tiers.length
        ? Math.min(...event.tiers.map((tier) => tier.priceCents))
        : null,
      seatsLeft: event.tiers.reduce((sum, tier) => sum + tier.seatsLeft, 0),
    }))
    .filter((event) => {
      const matchesText = !q
        || `${event.title} ${event.venue}`.toLowerCase().includes(q);
      const matchesCity = !city || event.city.toLowerCase() === city;
      const matchesPrice = maxPriceCents === undefined
        || (event.minPriceCents !== null && event.minPriceCents <= maxPriceCents);
      const matchesAvailability = !onlyAvailable || event.seatsLeft > 0;

      return matchesText && matchesCity && matchesPrice && matchesAvailability;
    });

  if (sort === 'date') {
    events.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  } else if (sort === 'price') {
    events.sort((a, b) => a.minPriceCents - b.minPriceCents);
  } else if (sort === 'availability') {
    events.sort((a, b) => b.seatsLeft - a.seatsLeft);
  } else {
    fail('VALIDATION', 'Unknown sort option');
  }

  return { events };
}

export async function getEvent(eventId) {
  const event = mockEvents.find((item) => item.id === eventId);

  if (!event || event.status !== 'published') {
    fail('NOT_FOUND', 'Event not found');
  }

  return copyEvent(event);
}

export async function createBooking({ tierId, quantity, userId = 'ada' } = {}) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    fail('VALIDATION', 'Quantity must be a whole number from 1 to 10');
  }

  const event = mockEvents.find((item) =>
    item.tiers.some((tier) => tier.id === tierId),
  );
  if (!event || event.status !== 'published') fail('NOT_FOUND', 'Ticket tier not found');

  const tier = event.tiers.find((item) => item.id === tierId);
  if (tier.seatsLeft < quantity) fail('SOLD_OUT', 'Not enough seats are available');

  const booking = {
    id: `mock-booking-${nextReference}`,
    reference: `MOCK${String(nextReference).padStart(4, '0')}`,
    userId,
    tierId,
    quantity,
    amountCents: tier.priceCents * quantity,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  nextReference += 1;

  tier.sold += quantity;
  tier.seatsLeft -= quantity;
  bookings.set(booking.reference, booking);

  return { ...booking };
}

export async function pay(reference, paymentToken, userId = 'ada') {
  const booking = bookings.get(reference);

  if (!booking) fail('NOT_FOUND', 'Booking not found');
  if (booking.userId !== userId) fail('FORBIDDEN', 'Not your booking');
  if (booking.status !== 'pending') {
    fail('INVALID_TRANSITION', 'Booking is not pending');
  }
  if (paymentToken === 'tok_declined') {
    fail('PAYMENT_DECLINED', 'The mock payment was declined');
  }
  if (paymentToken !== 'tok_success') {
    fail('VALIDATION', 'Unknown mock payment token');
  }

  booking.status = 'paid';
  return { ...booking };
}