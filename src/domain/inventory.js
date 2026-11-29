import { newId, referenceCode } from './ids.js';
import { Queue } from './waitlistQueue.js';
import { DomainError } from './errors.js';
import { summarizeEvent } from './eventSearch.js';
import {
  MAX_TICKETS_PER_BOOKING,
  assertSeatsAvailable,
  requireDate,
  requireQuantity,
  requireText,
  requireWholeNumber,
  seatsLeft,
} from './validation.js';

export { MAX_TICKETS_PER_BOOKING, seatsLeft };
const HOLDS_SEATS = new Set(['pending', 'paid']);

function requireStore(store) {
  if (!store || !(store.events instanceof Map) || !(store.tiers instanceof Map)
      || !(store.bookings instanceof Map) || !(store.bookingsByReference instanceof Map)
      || !(store.waitlists instanceof Map)) throw new DomainError('VALIDATION', 'A valid store is required');
}

function requireObject(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new DomainError('VALIDATION', field + ' must be an object');
  return value;
}

function getTier(store, tierId) {
  const tier = store.tiers.get(requireText(tierId, 'tierId'));
  if (!tier) throw new DomainError('NOT_FOUND', 'Ticket tier not found');
  return tier;
}

function getEvent(store, eventId) {
  const event = store.events.get(requireText(eventId, 'eventId'));
  if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
  return event;
}

export function createStore() {
  return {
    events: new Map(),
    tiers: new Map(),
    bookings: new Map(),
    bookingsByReference: new Map(),
    waitlists: new Map(),
  };
}

export function createEvent(store, options = {}) {
  requireStore(store);
  const input = requireObject(options, 'event');
  const event = {
    id: newId(),
    organizerId: input.organizerId === undefined ? null : requireText(input.organizerId, 'organizerId'),
    title: requireText(input.title, 'title'),
    city: requireText(input.city, 'city'),
    venue: input.venue === undefined ? '' : (typeof input.venue === 'string' ? input.venue.trim() : requireText(input.venue, 'venue')),
    startsAt: requireDate(input.startsAt, 'startsAt'),
    status: 'draft',
    tierIds: [],
  };
  store.events.set(event.id, event);
  return event;
}

export function addTier(store, eventId, options = {}) {
  requireStore(store);
  const event = getEvent(store, eventId);
  const input = requireObject(options, 'ticket tier');
  const tier = {
    id: newId(),
    eventId: event.id,
    name: requireText(input.name, 'tier name'),
    priceCents: requireWholeNumber(input.priceCents, 'priceCents', 0),
    capacity: requireWholeNumber(input.capacity, 'capacity', 1),
    sold: 0,
  };
  store.tiers.set(tier.id, tier);
  store.waitlists.set(tier.id, new Queue());
  event.tierIds.push(tier.id);
  return tier;
}

export function publishEvent(store, eventId) {
  requireStore(store);
  const event = getEvent(store, eventId);
  if (event.tierIds.length === 0) throw new DomainError('INVALID_STATE', 'Add at least one ticket tier before publishing');
  event.status = 'published';
  return event;
}

export function unpublishEvent(store, eventId) {
  requireStore(store);
  const event = getEvent(store, eventId);
  event.status = 'draft';
  return event;
}

export function listEventSummaries(store, options = {}) {
  requireStore(store);
  const input = requireObject(options, 'list options');
  const publishedOnly = input.publishedOnly === undefined ? true : input.publishedOnly;
  if (typeof publishedOnly !== 'boolean') throw new DomainError('VALIDATION', 'publishedOnly must be a boolean');
  return [...store.events.values()]
    .filter((event) => !publishedOnly || event.status === 'published')
    .map((event) => summarizeEvent(event, event.tierIds.map((id) => store.tiers.get(id))));
}

export function bookTickets(store, tierId, userId, quantity) {
  requireStore(store);
  const tier = getTier(store, tierId);
  const attendeeId = requireText(userId, 'userId');
  requireQuantity(quantity);
  assertSeatsAvailable(tier, quantity);
  const amountCents = tier.priceCents * quantity;
  if (!Number.isSafeInteger(amountCents)) throw new DomainError('VALIDATION', 'Booking total exceeds the supported money range');

  let reference;
  do { reference = referenceCode(); } while (store.bookingsByReference.has(reference));
  const booking = {
    id: newId(), reference, userId: attendeeId, tierId: tier.id, quantity,
    amountCents, status: 'pending', createdAt: new Date().toISOString(),
  };
  tier.sold += quantity;
  store.bookings.set(booking.id, booking);
  store.bookingsByReference.set(reference, booking);
  return booking;
}

export function findBookingByReference(store, reference) {
  requireStore(store);
  return store.bookingsByReference.get(requireText(reference, 'reference'));
}

export function cancelBooking(store, reference) {
  requireStore(store);
  const booking = findBookingByReference(store, reference);
  if (!booking) throw new DomainError('NOT_FOUND', 'Booking not found');
  if (!HOLDS_SEATS.has(booking.status)) throw new DomainError('INVALID_STATE', 'Booking cannot be cancelled from state ' + booking.status);
  const tier = getTier(store, booking.tierId);
  if (tier.sold < booking.quantity) throw new DomainError('INVALID_STATE', 'Tier inventory is inconsistent');
  tier.sold -= booking.quantity;
  booking.status = 'cancelled';
  return booking;
}

export function joinWaitlist(store, tierId, userId, quantity) {
  requireStore(store);
  const tier = getTier(store, tierId);
  requireQuantity(quantity);
  const attendeeId = requireText(userId, 'userId');
  if (seatsLeft(tier) >= quantity) throw new DomainError('NOT_SOLD_OUT', 'Seats are available, so book them instead');
  const queue = store.waitlists.get(tier.id);
  queue.enqueue({ userId: attendeeId, quantity });
  return { position: queue.size };
}

export function offerNextOnWaitlist(store, tierId) {
  requireStore(store);
  const tier = getTier(store, tierId);
  const queue = store.waitlists.get(tier.id);
  const head = queue.peek();
  if (!head || seatsLeft(tier) < head.quantity) return undefined;
  return queue.dequeue();
}
