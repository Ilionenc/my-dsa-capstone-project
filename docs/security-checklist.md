# Security checklist

- [ ] Keep `JWT_SECRET` and `TICKET_TOKEN_SECRET` out of Git; use separate random values and configure both in the server environment.
- [ ] Ticket QR codes contain only a signed booking reference and issue time. Never add attendee names or email addresses.
- [ ] Only staff accounts can submit check-ins. The database changes a paid booking to checked in with one conditional `UPDATE`, so a concurrent scan cannot admit twice.
- [ ] Invalid codes, tickets for another event, and cancelled or refunded bookings are rejected. A repeated scan reports the original check-in time.
- [ ] Login and check-in requests are limited per client IP. Do not trust forwarded IP headers unless a trusted proxy is configured.
- [ ] Every response includes a restrictive Content Security Policy, `X-Content-Type-Options: nosniff`, and a Referrer Policy. Browser scripts are external modules.
- [ ] Review dependency and workflow changes before merging; CI runs the test suite on pushes and pull requests.
