import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';

test('50 simultaneous bookings for one seat give 1 success and 49 SOLD_OUT', async (t) => {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(readFileSync(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
  t.after(() => database.close());

  const repository = createSqliteRepository(database);
  const eventService = createEventService(repository);
  const bookingService = createBookingService(
    repository,
    createMockPaymentGateway(),
  );

  const organizerId = 'oversell-test-organizer';

const event = await eventService.createEvent({
  title: 'One Seat Test',
  city: 'Lagos',
  venue: 'Test Hall',
  startsAt: '2027-06-03T17:00:00Z',
}, organizerId);

const tier = await eventService.addTier(event.id, organizerId, {
  name: 'Last Seat',
  priceCents: 10000,
  capacity: 1,
});

await eventService.publishEvent(event.id, organizerId);

  const results = await Promise.allSettled(
    Array.from({ length: 50 }, (_, index) =>
      bookingService.bookTickets(tier.id, `oversell-test-user-${index + 1}`, 1),
    ),
  );

  const successes = results.filter((result) => result.status === 'fulfilled');
  const soldOut = results.filter(
    (result) => result.status === 'rejected'
      && result.reason.code === 'SOLD_OUT',
  );

  assert.equal(successes.length, 1);
  assert.equal(soldOut.length, 49);

  const savedTier = await repository.getTierById(tier.id);
  assert.equal(savedTier.sold, 1);
  assert.equal((await repository.listBookings()).length, 1);
});