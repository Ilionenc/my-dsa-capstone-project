import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';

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
  const server = createServer(createApp({ eventService, bookingService }));

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(() => server.close());

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const send = (path, { method = 'GET', userId, body } = {}) =>
    fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(userId ? { 'x-user-id': userId } : {}),
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

  const eventResponse = await send('/api/events', {
    method: 'POST',
    userId: 'organizer-1',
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
    body: { name: 'General', priceCents: 2500, capacity: 3 },
  });
  assert.equal(tierResponse.status, 201);
  const tier = await tierResponse.json();

  const publishResponse = await send(`/api/events/${event.id}/publish`, {
    method: 'POST',
  });
  assert.equal(publishResponse.status, 200);
  assert.equal((await publishResponse.json()).status, 'published');

  const listResponse = await send('/api/events?city=Lagos&sortBy=date');
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).length, 1);

  const bookingResponse = await send('/api/bookings', {
    method: 'POST',
    userId: 'attendee-1',
    body: { tierId: tier.id, quantity: 2 },
  });
  assert.equal(bookingResponse.status, 201);
  const booking = await bookingResponse.json();
  assert.equal(booking.status, 'pending');
  assert.equal(booking.amountCents, 5000);

  const wrongOwnerResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', userId: 'attendee-2', body: {} },
  );
  assert.equal(wrongOwnerResponse.status, 403);
  assert.equal((await wrongOwnerResponse.json()).error.code, 'FORBIDDEN');

  const declinedResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', userId: 'attendee-1', body: { decline: true } },
  );
  assert.equal(declinedResponse.status, 402);
  assert.equal((await declinedResponse.json()).error.code, 'PAYMENT_DECLINED');

  const retryResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', userId: 'attendee-1', body: {} },
  );
  assert.equal(retryResponse.status, 200);
  assert.equal((await retryResponse.json()).status, 'paid');

  const payAgainResponse = await send(
    `/api/bookings/${booking.reference}/pay`,
    { method: 'POST', userId: 'attendee-1', body: {} },
  );
  assert.equal(payAgainResponse.status, 409);
  assert.equal((await payAgainResponse.json()).error.code, 'INVALID_TRANSITION');

  const cancelBookingResponse = await send('/api/bookings', {
    method: 'POST',
    userId: 'attendee-1',
    body: { tierId: tier.id, quantity: 1 },
  });
  const unpaidBooking = await cancelBookingResponse.json();

  const cancelResponse = await send(
    `/api/bookings/${unpaidBooking.reference}/cancel`,
    { method: 'POST', userId: 'attendee-1' },
  );
  assert.equal(cancelResponse.status, 200);
  assert.equal((await cancelResponse.json()).status, 'cancelled');

  const payCancelledResponse = await send(
    `/api/bookings/${unpaidBooking.reference}/pay`,
    { method: 'POST', userId: 'attendee-1', body: {} },
  );
  assert.equal(payCancelledResponse.status, 409);
  assert.equal((await payCancelledResponse.json()).error.code, 'INVALID_TRANSITION');

  const unpublishResponse = await send(`/api/events/${event.id}/unpublish`, {
    method: 'POST',
  });
  assert.equal(unpublishResponse.status, 200);
  assert.equal((await unpublishResponse.json()).status, 'draft');

  const publicEventsResponse = await send('/api/events');
  assert.deepEqual(await publicEventsResponse.json(), []);
});