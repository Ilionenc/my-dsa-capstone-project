# Event Ticketing API examples

Start the API with `npm start`. These examples use `curl` syntax and assume the
server is running at `http://localhost:3000`.

## 1. Create an event

```sh
curl -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -H "x-user-id: organizer-1" \
  -d '{"title":"Lagos Music Night","city":"Lagos","venue":"Central Hall","startsAt":"2027-01-15T18:00:00Z"}'
```

Copy the event's `id` from the response.

## 2. Add a ticket tier

```sh
curl -X POST http://localhost:3000/api/events/EVENT_ID/tiers \
  -H "Content-Type: application/json" \
  -d '{"name":"General","priceCents":25000,"capacity":100}'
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
  -H "x-user-id: attendee-1" \
  -d '{"tierId":"TIER_ID","quantity":2}'
```

Copy the booking's `reference` from the response. A new booking is pending.

## 6. Try a declined mock payment

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/pay \
  -H "Content-Type: application/json" \
  -H "x-user-id: attendee-1" \
  -d '{"decline":true}'
```

The response has error code `PAYMENT_DECLINED`; the booking remains pending.
The mock gateway does not accept or receive a card number.

## 7. Pay successfully or retry after a decline

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/pay \
  -H "Content-Type: application/json" \
  -H "x-user-id: attendee-1" \
  -d '{}'
```

A successful response shows the booking with status `paid`. Only the attendee
who created the booking can pay for it.

## 8. Cancel an unpaid booking

Use the reference for a pending booking:

```sh
curl -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/cancel \
  -H "x-user-id: attendee-1"
```

## 9. Unpublish an event

```sh
curl -X POST http://localhost:3000/api/events/EVENT_ID/unpublish
```