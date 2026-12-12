import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createCheckinService } from '../src/services/checkinService.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';
import { signTicketToken } from '../src/lib/ticketToken.js';
import { signToken } from '../src/lib/token.js';
import { createApp } from '../src/http/app.js';

process.env.JWT_SECRET ??= 'build-9-test-login-secret-which-is-long-enough';
const ticketSecret = 'build-9-test-ticket-secret-distinct-and-long';

function setup(t) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(readFileSync(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
  t.after(() => db.close());
  const repository = createSqliteRepository(db);
  const eventService = createEventService(repository);
  const gateway = createMockPaymentGateway();
  const bookingService = createBookingService(repository, gateway);
  const checkinService = createCheckinService(repository, { secret: ticketSecret });
  const app = createApp({ eventService, bookingService, checkinService });
  return { db, repository, eventService, gateway, bookingService, checkinService, app };
}

async function paidBooking(app, { start = '2027-06-01T17:00:00.000Z', title = 'Check-in test' } = {}) {
  const event = await app.eventService.createEvent({ title, city: 'Lagos', venue: 'Hall', startsAt: start }, 'org');
  const tier = await app.eventService.addTier(event.id, 'org', { name: 'General', priceCents: 500, capacity: 2 });
  await app.eventService.publishEvent(event.id, 'org');
  const booking = await app.bookingService.bookTickets(tier.id, 'attendee', 1);
  await app.bookingService.payBooking(booking.reference, 'attendee');
  return { event, tier, booking };
}

test('edited ticket code is rejected as INVALID', async (t) => {
  const app = setup(t);
  const { event, booking } = await paidBooking(app);
  const { ticketCode } = await app.checkinService.issueTicketCode(booking.reference, 'attendee');
  const edited = ticketCode.slice(0, -1) + (ticketCode.endsWith('A') ? 'B' : 'A');
  await assert.rejects(app.checkinService.checkIn(edited, event.id), { code: 'INVALID' });
});

test('valid paid ticket admits once and a duplicate reports first-use time', async (t) => {
  const app = setup(t);
  const { event, booking } = await paidBooking(app);
  const { ticketCode } = await app.checkinService.issueTicketCode(booking.reference, 'attendee');
  const first = await app.checkinService.checkIn(ticketCode, event.id);
  assert.equal(first.status, 'checked_in');
  await assert.rejects(app.checkinService.checkIn(ticketCode, event.id), (error) => {
    assert.equal(error.code, 'DUPLICATE_SCAN');
    assert.equal(error.details.firstUsedAt, first.checkedInAt);
    return true;
  });
});

test('cancelled booking ticket code is rejected', async (t) => {
  const app = setup(t);
  const { event, tier, booking: paid } = await paidBooking(app);
  const refundedCode = (await app.checkinService.issueTicketCode(paid.reference, 'attendee')).ticketCode;
  await app.bookingService.cancelBooking(paid.reference, 'attendee');
  await assert.rejects(app.checkinService.checkIn(refundedCode, event.id), { code: 'INVALID_STATE' });

  const booking = await app.bookingService.bookTickets(tier.id, 'cancelled-attendee', 1);
  const ticketCode = signTicketToken(booking.reference, { secret: ticketSecret });
  await app.bookingService.cancelBooking(booking.reference, 'cancelled-attendee');
  await assert.rejects(app.checkinService.checkIn(ticketCode, event.id), { code: 'INVALID_STATE' });
});

test('ticket code is rejected when scanned at a different event', async (t) => {
  const app = setup(t);
  const { event, booking } = await paidBooking(app);
  const otherEvent = await app.eventService.createEvent({
    title: 'Other event', city: 'Abuja', venue: 'Other Hall', startsAt: '2027-06-02T17:00:00.000Z',
  }, 'org');
  await app.eventService.addTier(otherEvent.id, 'org', { name: 'General', priceCents: 500, capacity: 2 });
  await app.eventService.publishEvent(otherEvent.id, 'org');
  const { ticketCode } = await app.checkinService.issueTicketCode(booking.reference, 'attendee');
  await assert.rejects(app.checkinService.checkIn(ticketCode, otherEvent.id), { code: 'WRONG_EVENT' });
  assert.equal((await app.repository.getBookingByReference(booking.reference)).status, 'paid');
  assert.ok(event.id !== otherEvent.id);
});

test('non-staff role cannot check in a ticket', async (t) => {
  const app = setup(t);
  const { event, booking } = await paidBooking(app);
  const { ticketCode } = await app.checkinService.issueTicketCode(booking.reference, 'attendee');
  const server = createServer(app.app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/checkin`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${signToken({ sub: 'attendee', role: 'attendee' })}` },
    body: JSON.stringify({ ticketCode, eventId: event.id }),
  });
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, 'FORBIDDEN');
});

test('only the attendee who owns a paid booking can obtain its ticket code', async (t) => {
  const app = setup(t);
  const { booking } = await paidBooking(app);
  const server = createServer(app.app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/bookings/${booking.reference}/ticket-code`;
  const own = await fetch(url, { headers: { authorization: `Bearer ${signToken({ sub: 'attendee', role: 'attendee' })}` } });
  assert.equal(own.status, 200);
  assert.equal(typeof (await own.json()).ticketCode, 'string');
  const other = await fetch(url, { headers: { authorization: `Bearer ${signToken({ sub: 'another-attendee', role: 'attendee' })}` } });
  assert.equal(other.status, 404);
  assert.equal((await other.json()).error.code, 'NOT_FOUND');
});

test('two simultaneous scans admit exactly one staff request', async (t) => {
  const app = setup(t);
  const { event, booking } = await paidBooking(app);
  const { ticketCode } = await app.checkinService.issueTicketCode(booking.reference, 'attendee');
  const staffToken = signToken({ sub: 'staff-test', role: 'staff' });
  const server = createServer(app.app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/checkin`;
  const scan = () => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ ticketCode, eventId: event.id }),
  });
  const responses = await Promise.all([scan(), scan()]);
  const bodies = await Promise.all(responses.map((response) => response.json()));
  assert.equal(responses.filter((response) => response.status === 200).length, 1);
  assert.equal(responses.filter((response) => response.status === 409 && response.statusText === 'Conflict').length, 1);
  assert.deepEqual(bodies.map((body) => body.error?.code ?? body.status).sort(), ['DUPLICATE_SCAN', 'checked_in']);
  assert.equal((await app.repository.getBookingByReference(booking.reference)).status, 'checked_in');
});
