# Event Ticketing API examples

## Build 9 ticket check-in

Copy `.env.example` to `.env`, replace both secret placeholders with different random values of at least 32 characters, and start with `npm start`. Never commit `.env` or paste its values into a shared log.

After logging in, keep the returned tokens in environment variables. The ticket endpoint is for the attendee who owns the paid booking; its signed payload contains only the booking reference and issue time.

```sh
curl -s "http://localhost:3000/api/bookings/$BOOKING_REFERENCE/ticket-code" \
  -H "Authorization: Bearer $ATTENDEE_TOKEN"
```

The response contains `ticketCode`. Staff select the event being checked at and submit that code:

```sh
curl -s -X POST "http://localhost:3000/api/checkin" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"eventId":"EVENT_ID","ticketCode":"PASTE_TICKET_CODE"}'
```

The first valid scan changes the paid booking to `checked_in`. A repeat returns `DUPLICATE_SCAN` and `firstUsedAt`; a code for another event returns `WRONG_EVENT`.

Start the API with `npm start`. These examples use `curl` syntax and assume the
server is running at `http://localhost:3000`.


## Authentication

Sign up once for an organizer account and once for an attendee account. Each
response includes a `token`. Use the organizer token for event changes and the
attendee token for booking actions.

```sh
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"ORGANIZER_EMAIL","password":"YOUR_PASSWORD","role":"organizer"}'
```

```sh
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"ATTENDEE_EMAIL","password":"YOUR_PASSWORD","role":"attendee"}'
```

The response has this shape:

```json
{
  "user": { "id": "…", "email": "…", "role": "organizer" },
  "token": "TOKEN_FROM_RESPONSE"
}
```

Copy each response token into a shell variable for the following examples.
These are placeholders; do not save a real token in this document.

```sh
ORGANIZER_TOKEN="paste-organizer-token-here"
ATTENDEE_TOKEN="paste-attendee-token-here"
```

To log in again later, send the registered email and password to:

```sh
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"YOUR_EMAIL","password":"YOUR_PASSWORD"}'
```

Protected requests use the matching token like this:

```sh
-H "Authorization: Bearer $ORGANIZER_TOKEN"
-H "Authorization: Bearer $ATTENDEE_TOKEN"
```

## 1. Create an event

```sh
curl -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ORGANIZER_TOKEN" \
  -d '{"title":"Lagos Music Night","city":"Lagos","venue":"Central Hall","startsAt":"2027-01-15T18:00:00Z"}'
```

Copy the event's `id` from the response.

## 2. Add a ticket tier

```sh
curl -s -X POST http://localhost:3000/api/events/$EVENT_ID/tiers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ORGANIZER_TOKEN" \
  -d '{"name":"General","priceCents":250000,"capacity":100}'
```

Copy the tier's `id` from the response. `priceCents` is a whole number of cents.

## 3. Publish the event

```sh
curl -X POST http://localhost:3000/api/events/EVENT_ID/publish
```

## 4. Search and list published events

```sh
curl "http://localhost:3000/api/events?city=Lagos&sortBy=date"
```

Other supported query parameters include `q`, `from`, `to`, `maxPriceCents`,
and `onlyAvailable`.

## 5. Book tickets

```sh
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ATTENDEE_TOKEN" \
  -d '{"tierId":"TIER_ID","quantity":2}'
```

Copy the booking's `reference` from the response. A new booking is pending.

## 6. Try a declined mock payment

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/pay \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ATTENDEE_TOKEN" \
  -d '{"decline":true}'
```

The response has error code `PAYMENT_DECLINED`; the booking remains pending.
The mock gateway does not accept or receive a card number.

## 7. Pay successfully or retry after a decline

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/pay \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ATTENDEE_TOKEN" \
  -d '{}'
```

A successful response shows the booking with status `paid`. Only the attendee
who created the booking can pay for it.

## 8. Cancel an unpaid booking

Use the reference for a pending booking:

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/cancel \
  -H "Authorization: Bearer $ATTENDEE_TOKEN"
```

## 9. Unpublish an event

```sh
curl -X POST http://localhost:3000/api/events/EVENT_ID/unpublish
```

## Build 8: refunds, waitlists, and expiry

To preview the refund before cancelling a paid booking, use the attendee token:

```sh
curl http://localhost:3000/api/bookings/BOOKING_REFERENCE/cancel-quote \
  -H "Authorization: Bearer $ATTENDEE_TOKEN"
```

The response contains `refundCents`. The policy returns 100% at least 7 days
before the event, 50% from 2 days up to less than 7 days, and 0% under 2 days.
Cancelling uses the same route as before and refunds the quoted amount; a pending
booking can also be cancelled and releases its seats without a refund.

Join a sold-out tier's waitlist:

```sh
curl -X POST http://localhost:3000/api/waitlist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ATTENDEE_TOKEN" \
  -d '{"tierId":"TIER_ID"}'
```

A freed seat is held for the first waiting attendee. Retrieve your active offers:

```sh
curl http://localhost:3000/api/waitlist/offers \
  -H "Authorization: Bearer $ATTENDEE_TOKEN"
```

Accept an offer before its `expiresAt` deadline. Acceptance creates a pending
booking with the normal payment hold:

```sh
curl -X POST http://localhost:3000/api/waitlist/OFFER_ID/accept \
  -H "Authorization: Bearer $ATTENDEE_TOKEN"
```

If the attendee does not accept before the deadline, the offer expires and the
seat is offered to the next person. Pending bookings also expire after
`BOOKING_HOLD_MS` (default 10 minutes); the server's maintenance job releases
their seats and offers them to the waitlist. `WAITLIST_OFFER_MS` controls the
offer duration (default 5 minutes), and `MAINTENANCE_INTERVAL_MS` controls how
often the server checks expired holds and offers (default 15 seconds).
