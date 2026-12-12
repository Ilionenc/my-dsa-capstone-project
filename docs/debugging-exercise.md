# Build 8 debugging exercise: concurrent paid cancellation

## Scenario

Two cancellation requests for the same paid booking arrive at nearly the same time. The attendee should receive one refund and the ticket inventory must be released once. The existing Build 8 integration test is `test/build8.test.js`, named “paid cancellation refunds once, releases once, and rejects a second cancellation”.

## Reproduce and investigate

1. From the project root, run `npm test` and confirm that test passes.
2. Read `cancelBooking` in `src/services/bookingService.js` and `completeBookingCancellation` in `src/repositories/sqlite.js`.
3. Consider this deliberately faulty repository implementation. It updates the booking conditionally but ignores the affected-row count, then releases inventory unconditionally:

```js
async completeBookingCancellation(reference, expectedStatus, nextStatus, refundCents, reason) {
  return transaction(() => {
    const row = database.prepare(
      'SELECT * FROM bookings WHERE reference = ?',
    ).get(reference);
    if (!row) return false;

    database.prepare(
      'UPDATE bookings SET status = ?, refund_cents = ?, cancel_reason = ? WHERE id = ? AND status = ?',
    ).run(nextStatus, refundCents, reason, row.id, expectedStatus);

    database.prepare(
      'UPDATE ticket_tiers SET sold = sold - ? WHERE id = ?',
    ).run(row.quantity, row.tier_id);

    return true;
  });
}
```

4. Explain what can happen when two requests both read the paid booking before either update. Identify which database result tells the code whether this request won the status change.
5. State the smallest safe correction and the expected outcome for two simultaneous cancellations.

Do not paste the faulty example into the application. It is included here as a debugging exercise only.

## Answer and debugging write-up

The faulty function can release the same booking’s seats twice. Both requests may read a `paid` row. The first conditional status update changes one row; the second changes zero rows because the status is no longer `paid`. Since the faulty code ignores `changes` and decrements the tier in either case, inventory is released twice even though only one cancellation won.

The fix is a compare-and-set: update the booking with `WHERE status = expectedStatus`, inspect `result.changes`, and return failure without touching inventory unless exactly one row changed. Keep the winning status update and the guarded seat decrement in one SQLite transaction. This makes the booking status the gate for releasing inventory; a second cancellation cannot win that gate.

The payment refund is an external side effect, so SQLite cannot include it in the same transaction. The mock gateway therefore uses the booking reference as an idempotency key, and the repository CAS still ensures only the winning cancellation releases seats. Tests assert one fulfilled cancellation, one rejected cancellation, a `refunded` booking, zero seats sold after release, and one gateway refund record.

## Verification

The project test suite passed with 58 tests and no failures after adding a separate refund-failure test. That test also checks that when the gateway rejects a refund, the booking remains paid and its seat stays reserved.
