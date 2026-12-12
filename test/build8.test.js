import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createSeatService } from '../src/services/seatService.js';
import { createWaitlistService } from '../src/services/waitlistService.js';
import { createMaintenanceJob } from '../src/jobs/maintenance.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';
import { createClock } from '../src/lib/clock.js';

function setup(t) {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(readFileSync(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
  t.after(() => database.close());

  let nowMs = Date.parse('2027-01-01T00:00:00.000Z');
  const clock = createClock(() => new Date(nowMs++));
  const repository = createSqliteRepository(database);
  const gateway = createMockPaymentGateway();
  const eventService = createEventService(repository);
  const seatService = createSeatService(repository, { clock, offerDurationMs: 60_000 });
  const waitlistService = createWaitlistService(repository, seatService, {
    clock, offerDurationMs: 60_000, bookingHoldMs: 120_000,
  });
  const bookingService = createBookingService(repository, gateway, {
    clock, bookingHoldMs: 120_000, seatService,
  });
  const maintenance = createMaintenanceJob({ repository, seatService, waitlistService, clock });

  async function makeTier(capacity = 1) {
    const event = await eventService.createEvent({
      title: 'Build 8 Test Event', city: 'Lagos', venue: 'Test Hall',
      startsAt: new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }, 'build8-organizer');
    const tier = await eventService.addTier(event.id, 'build8-organizer', {
      name: 'General', priceCents: 101, capacity,
    });
    await eventService.publishEvent(event.id, 'build8-organizer');
    return { event, tier };
  }

  return {
    get nowMs() { return nowMs; },
    set nowMs(value) { nowMs = value; },
    clock, repository, gateway, eventService, seatService, waitlistService,
    bookingService, maintenance, makeTier,
  };
}

test('paid cancellation refunds once, releases once, and rejects a second cancellation', async (t) => {
  const app = setup(t);
  const { tier } = await app.makeTier();
  const booking = await app.bookingService.bookTickets(tier.id, 'attendee-a', 1);
  await app.bookingService.payBooking(booking.reference, 'attendee-a');

  const results = await Promise.allSettled([
    app.bookingService.cancelBooking(booking.reference, 'attendee-a'),
    app.bookingService.cancelBooking(booking.reference, 'attendee-a'),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal((await app.repository.getBookingByReference(booking.reference)).status, 'refunded');
  assert.equal((await app.repository.getBookingByReference(booking.reference)).refundCents, 101);
  assert.equal((await app.repository.getTierById(tier.id)).sold, 0);
  assert.equal(app.gateway.listRefunds().length, 1);
  await assert.rejects(
    app.bookingService.cancelBooking(booking.reference, 'attendee-a'),
    { code: 'INVALID_TRANSITION' },
  );
  assert.equal((await app.repository.getTierById(tier.id)).sold, 0);
});

test('failed refund leaves booking paid and keeps its seat reserved', async (t) => {
  const app = setup(t);
  const { tier } = await app.makeTier();
  const booking = await app.bookingService.bookTickets(tier.id, 'refund-failure-user', 1);
  await app.bookingService.payBooking(booking.reference, 'refund-failure-user');
  app.gateway.refund = async () => ({ success: false });

  await assert.rejects(
    app.bookingService.cancelBooking(booking.reference, 'refund-failure-user'),
    { code: 'REFUND_FAILED' },
  );
  assert.equal((await app.repository.getBookingByReference(booking.reference)).status, 'paid');
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1);
});
test('waitlist offers the first person, holds the seat, then passes an expired offer to the next', async (t) => {
  const app = setup(t);
  const { tier } = await app.makeTier();
  const availableTierEvent = await app.makeTier(2);
  await assert.rejects(app.waitlistService.join(availableTierEvent.tier.id, 'early-user'), { code: 'NOT_SOLD_OUT' });
  const original = await app.bookingService.bookTickets(tier.id, 'buyer', 1);
  await app.bookingService.payBooking(original.reference, 'buyer');
  const a = await app.waitlistService.join(tier.id, 'waitlist-a');
  await assert.rejects(app.waitlistService.join(tier.id, 'waitlist-a'), { code: 'ALREADY_ON_WAITLIST' });
  const b = await app.waitlistService.join(tier.id, 'waitlist-b');
  await app.waitlistService.join(tier.id, 'waitlist-c');

  await app.bookingService.cancelBooking(original.reference, 'buyer');
  assert.equal((await app.waitlistService.listOffers('waitlist-a')).length, 1);
  assert.equal((await app.waitlistService.listOffers('waitlist-b')).length, 0);
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1);

  const offerA = (await app.waitlistService.listOffers('waitlist-a'))[0];
  app.nowMs = Date.parse(offerA.expiresAt) + 1;
  await app.maintenance.run();
  await assert.rejects(app.waitlistService.acceptOffer(a.id, 'waitlist-a'), { code: 'OFFER_EXPIRED' });
  const offersB = await app.waitlistService.listOffers('waitlist-b');
  assert.equal(offersB.length, 1);
  assert.equal(offersB[0].id, b.id);
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1);

  const accepted = await app.waitlistService.acceptOffer(b.id, 'waitlist-b');
  assert.equal(accepted.status, 'pending');
  assert.equal(accepted.quantity, 1);
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1);
});

test('maintenance expires unpaid holds, releases seats, and rejects late payment', async (t) => {
  const app = setup(t);
  const { tier } = await app.makeTier();
  const pending = await app.bookingService.bookTickets(tier.id, 'pending-user', 1);
  await app.waitlistService.join(tier.id, 'waiting-user');

  app.nowMs = Date.parse(pending.expiresAt) + 1;
  const result = await app.maintenance.run();
  assert.equal(result.expiredBookings, 1);
  const expired = await app.repository.getBookingByReference(pending.reference);
  assert.equal(expired.status, 'cancelled');
  assert.equal(expired.cancelReason, 'expired');
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1); // seat now held by the waitlist offer
  assert.equal((await app.waitlistService.listOffers('waiting-user')).length, 1);
  await assert.rejects(app.bookingService.payBooking(pending.reference, 'pending-user'), { code: 'BOOKING_EXPIRED' });
});

test('maintenance leaves paid bookings and their seats unchanged', async (t) => {
  const app = setup(t);
  const { tier } = await app.makeTier();
  const paid = await app.bookingService.bookTickets(tier.id, 'paid-user', 1);
  await app.bookingService.payBooking(paid.reference, 'paid-user');
  app.nowMs = Date.parse(paid.expiresAt) + 1;
  const result = await app.maintenance.run();
  assert.equal(result.expiredBookings, 0);
  assert.equal((await app.repository.getBookingByReference(paid.reference)).status, 'paid');
  assert.equal((await app.repository.getTierById(tier.id)).sold, 1);
});
