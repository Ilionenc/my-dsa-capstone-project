import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createAuthService } from '../src/services/authService.js';
import { signToken } from '../src/lib/token.js';
import { createApp } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';

test('event and booking API supports the Build 4 flow over HTTP', async (t) => {
  const repository = createMemoryRepository();
  const eventService = createEventService(repository);
  const bookingService = createBookingService(
    repository,
    createMockPaymentGateway(),
  );
  const authService = createAuthService(repository);
  const server = createServer(createApp({ eventService, bookingService, authService }));

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => server.close());

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const send = (path, { method = 'GET', token, body } = {}) =>
  fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const signup = async (email, role) => {
  const response = await send('/api/auth/signup', {
    method: 'POST',
    body: { email, password: 'test-pass-123', role },
  });

  assert.equal(response.status, 201);
  return response.json();
};

const organizer = await signup('organizer@example.test', 'organizer');
const attendee = await signup('attendee@example.test', 'attendee');
const otherAttendee = await signup('other@example.test', 'attendee');
const secondOrganizer = await signup(
  'second-organizer@example.test',
  'organizer',
);

assert.equal(Object.hasOwn(attendee.user, 'passwordHash'), false);

const loginResponse = await send('/api/auth/login', {
  method: 'POST',
  body: { email: 'attendee@example.test', password: 'test-pass-123' },
});
assert.equal(loginResponse.status, 200);
assert.equal(typeof (await loginResponse.json()).token, 'string');

const badTokenResponse = await send('/api/auth/me', {
  token: 'not.a.valid.token',
});
assert.equal(badTokenResponse.status, 401);
assert.equal((await badTokenResponse.json()).error.code, 'UNAUTHENTICATED');

const expiredToken = signToken(
  { sub: attendee.user.id, role: 'attendee' },
  { now: Date.now() - 2 * 60 * 60 * 1000 },
);
const expiredTokenResponse = await send('/api/auth/me', {
  token: expiredToken,
});
assert.equal(expiredTokenResponse.status, 401);
assert.equal((await expiredTokenResponse.json()).error.code, 'UNAUTHENTICATED');

const wrongRoleResponse = await send('/api/events', {
  method: 'POST',
  token: attendee.token,
  body: {
    title: 'Should Be Rejected',
    city: 'Lagos',
    venue: 'Test Hall',
    startsAt: '2027-01-15T18:00:00Z',
  },
});
assert.equal(wrongRoleResponse.status, 403);
assert.equal((await wrongRoleResponse.json()).error.code, 'FORBIDDEN');

  const eventResponse = await send('/api/events', {
    method: 'POST',
    token: organizer.token,
    body: {
      title: 'Build 4 Test Event',
      city: 'Lagos',
      venue: 'Test Hall',
      startsAt: '2026-12-10T17:00:00Z',
    },
  });
  assert.equal(eventResponse.status, 201);
  const event = await eventResponse.json();

  const tierResponse = await send(`/api/events/${event.id}/tiers`, {
  method: 'POST',
  token: organizer.token,
  body: { name: 'General', priceCents: 2500, capacity: 3 },
});
  assert.equal(tierResponse.status, 201);
  const tier = await tierResponse.json();

  const duplicateTierResponse = await send(`/api/events/${event.id}/tiers`, {
  method: 'POST',
  token: organizer.token,
  body: { name: 'General', priceCents: 250000, capacity: 100 },
});
assert.equal(duplicateTierResponse.status, 409);
assert.equal((await duplicateTierResponse.json()).error.code, 'INVALID_STATE');

  const publishResponse = await send(`/api/events/${event.id}/publish`, {
  method: 'POST',
  token: organizer.token,
});
  assert.equal(publishResponse.status, 200);
assert.equal((await publishResponse.json()).status, 'published');

const wrongOrganizerResponse = await send(
  `/api/events/${event.id}/unpublish`,
  {
    method: 'POST',
    token: secondOrganizer.token,
    body: {},
  },
);
assert.equal(wrongOrganizerResponse.status, 403);
assert.equal((await wrongOrganizerResponse.json()).error.code, 'FORBIDDEN');

  const listResponse = await send('/api/events?city=Lagos&sortBy=date');
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).length, 1);

  const bookingResponse = await send('/api/bookings', {
    method: 'POST',
    token: attendee.token,
    body: { tierId: tier.id, quantity: 2 },
  });
  assert.equal(bookingResponse.status, 201);
  const booking = await bookingResponse.json();
  assert.equal(booking.status, 'pending');
  assert.equal(booking.amountCents, 5000);

const privateBookingResponse = await send(
  `/api/bookings/${booking.reference}`,
  { token: otherAttendee.token },
);
  assert.equal(privateBookingResponse.status, 404);
  assert.equal((await privateBookingResponse.json()).error.code, 'NOT_FOUND');

  const wrongOwnerResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', token: otherAttendee.token, body: {} },
  );
  assert.equal(wrongOwnerResponse.status, 403);
  assert.equal((await wrongOwnerResponse.json()).error.code, 'FORBIDDEN');

  const declinedResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', token: attendee.token, body: { decline: true } },
  );
  assert.equal(declinedResponse.status, 402);
  assert.equal((await declinedResponse.json()).error.code, 'PAYMENT_DECLINED');

  const retryResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', token: attendee.token, body: {} },
  );
  assert.equal(retryResponse.status, 200);
  assert.equal((await retryResponse.json()).status, 'paid');

  const payAgainResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', token: attendee.token, body: {} },
  );
  assert.equal(payAgainResponse.status, 409);
  assert.equal((await payAgainResponse.json()).error.code, 'INVALID_TRANSITION');

  const cancelBookingResponse = await send('/api/bookings', {
    method: 'POST',
    token: attendee.token,
    body: { tierId: tier.id, quantity: 1 },
  });
  const unpaidBooking = await cancelBookingResponse.json();

  const cancelResponse = await send(
    `/api/bookings/${unpaidBooking.reference}/cancel`,
    { method: 'POST', token: attendee.token },
  );
  assert.equal(cancelResponse.status, 200);
  assert.equal((await cancelResponse.json()).status, 'cancelled');

  const payCancelledResponse = await send(
    `/api/bookings/${unpaidBooking.reference}/pay`,
    { method: 'POST', token: attendee.token, body: {} },
  );
  assert.equal(payCancelledResponse.status, 409);
  assert.equal((await payCancelledResponse.json()).error.code, 'INVALID_TRANSITION');

  const unpublishResponse = await send(`/api/events/${event.id}/unpublish`, {
  method: 'POST',
  token: organizer.token,
});
  assert.equal(unpublishResponse.status, 200);
  assert.equal((await unpublishResponse.json()).status, 'draft');

  const publicEventsResponse = await send('/api/events');
  assert.deepEqual(await publicEventsResponse.json(), []);
});