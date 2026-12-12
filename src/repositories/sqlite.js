function mapEvent(row) {
  if (!row) return undefined;
  return { id: row.id, organizerId: row.organizer_id, title: row.title, city: row.city, venue: row.venue, startsAt: row.starts_at, status: row.status };
}
function mapTier(row) {
  if (!row) return undefined;
  return { id: row.id, eventId: row.event_id, name: row.name, priceCents: row.price_cents, capacity: row.capacity, sold: row.sold };
}
function mapBooking(row) {
  if (!row) return undefined;
  return { id: row.id, reference: row.reference, userId: row.user_id, tierId: row.tier_id, quantity: row.quantity, amountCents: row.amount_cents, refundCents: row.refund_cents ?? 0, status: row.status, createdAt: row.created_at, expiresAt: row.expires_at ?? null, cancelReason: row.cancel_reason ?? null, checkedInAt: row.checked_in_at ?? null };
}
function mapUser(row) {
  if (!row) return undefined;
  return { id: row.id, name: row.name, email: row.email, passwordHash: row.password_hash, role: row.role };
}
function mapWaitlistEntry(row) {
  if (!row) return undefined;
  return { id: row.id, tierId: row.tier_id, userId: row.user_id, quantity: row.quantity, status: row.status, createdAt: row.created_at, offeredAt: row.offered_at ?? null, offerExpiresAt: row.offer_expires_at ?? null };
}

export function createSqliteRepository(database) {
  if (!database || typeof database.prepare !== 'function') throw new TypeError('A SQLite database connection is required.');
  function transaction(action) {
    database.exec('BEGIN IMMEDIATE');
    try { const result = action(); database.exec('COMMIT'); return result; }
    catch (error) { database.exec('ROLLBACK'); throw error; }
  }
  const ensureUser = database.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)');
  const insertUser = database.prepare("INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, email=excluded.email, password_hash=excluded.password_hash, role=excluded.role");
  const insertEvent = database.prepare("INSERT INTO events (id, organizer_id, title, city, venue, starts_at, status) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET organizer_id=excluded.organizer_id, title=excluded.title, city=excluded.city, venue=excluded.venue, starts_at=excluded.starts_at, status=excluded.status");
  const insertTier = database.prepare("INSERT INTO ticket_tiers (id, event_id, name, price_cents, capacity, sold) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET event_id=excluded.event_id, name=excluded.name, price_cents=excluded.price_cents, capacity=excluded.capacity, sold=excluded.sold");
  const insertBooking = database.prepare("INSERT INTO bookings (id, reference, user_id, tier_id, quantity, amount_cents, refund_cents, status, created_at, expires_at, cancel_reason, checked_in_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET reference=excluded.reference, user_id=excluded.user_id, tier_id=excluded.tier_id, quantity=excluded.quantity, amount_cents=excluded.amount_cents, refund_cents=excluded.refund_cents, status=excluded.status, created_at=excluded.created_at, expires_at=excluded.expires_at, cancel_reason=excluded.cancel_reason, checked_in_at=excluded.checked_in_at");
  const reserve = database.prepare('UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity');
  function saveBookingRow(b) {
    ensureUser.run(b.userId);
    insertBooking.run(b.id, b.reference, b.userId, b.tierId, b.quantity, b.amountCents, b.refundCents ?? 0, b.status, b.createdAt, b.expiresAt ?? null, b.cancelReason ?? null, b.checkedInAt ?? null);
    return b;
  }
  return {
    async saveUser(u) { insertUser.run(u.id, u.name ?? null, u.email, u.passwordHash, u.role); return u; },
    async getUserByEmail(email) { return mapUser(database.prepare('SELECT * FROM users WHERE email=?').get(email)); },
    async getUserById(id) { return mapUser(database.prepare('SELECT * FROM users WHERE id=?').get(id)); },
    async saveEvent(e) { if (e.organizerId) ensureUser.run(e.organizerId); insertEvent.run(e.id,e.organizerId,e.title,e.city,e.venue,e.startsAt,e.status); return e; },
    async getEventById(id) { return mapEvent(database.prepare('SELECT * FROM events WHERE id=?').get(id)); },
    async listEvents() { return database.prepare('SELECT * FROM events ORDER BY rowid').all().map(mapEvent); },
    async reserveSeats(id,q) { return reserve.run(q,id,q).changes === 1; },
    async releaseSeats(id,q) { return database.prepare('UPDATE ticket_tiers SET sold=sold-? WHERE id=? AND sold>=?').run(q,id,q).changes === 1; },
    async saveTier(t) { insertTier.run(t.id,t.eventId,t.name,t.priceCents,t.capacity,t.sold); return t; },
    async getTierById(id) { return mapTier(database.prepare('SELECT * FROM ticket_tiers WHERE id=?').get(id)); },
    async listTiersByEventId(id) { return database.prepare('SELECT * FROM ticket_tiers WHERE event_id=? ORDER BY rowid').all(id).map(mapTier); },
    async saveBooking(b) { return saveBookingRow(b); },
    async getBookingById(id) { return mapBooking(database.prepare('SELECT * FROM bookings WHERE id=?').get(id)); },
    async getBookingByReference(ref) { return mapBooking(database.prepare('SELECT * FROM bookings WHERE reference=?').get(ref)); },
    async checkInPaidBooking(reference, eventId, checkedInAt) {
      const result = database.prepare(`
        UPDATE bookings
        SET status = 'checked_in', checked_in_at = ?
        WHERE reference = ? AND status = 'paid'
          AND tier_id IN (SELECT id FROM ticket_tiers WHERE event_id = ?)
      `).run(checkedInAt, reference, eventId);
      if (result.changes !== 1) return undefined;
      return mapBooking(database.prepare('SELECT * FROM bookings WHERE reference=?').get(reference));
    },
    async listBookings() { return database.prepare('SELECT * FROM bookings ORDER BY rowid').all().map(mapBooking); },
    async listBookingsByUserId(id) { return database.prepare('SELECT * FROM bookings WHERE user_id=? ORDER BY rowid').all(id).map(mapBooking); },
    async completeBookingCancellation(ref, expected, next, refundCents, reason) {
      return transaction(() => {
        const row = database.prepare('SELECT * FROM bookings WHERE reference=?').get(ref);
        if (!row || row.status !== expected) return false;
        const changed = database.prepare('UPDATE bookings SET status=?,refund_cents=?,cancel_reason=? WHERE id=? AND status=?').run(next,refundCents,reason,row.id,expected).changes;
        if (changed !== 1) return false;
        const released = database.prepare('UPDATE ticket_tiers SET sold=sold-? WHERE id=? AND sold>=?').run(row.quantity,row.tier_id,row.quantity).changes;
        if (released !== 1) throw new Error('Tier inventory is inconsistent during cancellation.');
        return mapBooking(database.prepare('SELECT * FROM bookings WHERE id=?').get(row.id));
      });
    },
    async listExpiredPendingBookings(now) {
      return database.prepare("SELECT * FROM bookings WHERE status='pending' AND expires_at IS NOT NULL AND expires_at<=? ORDER BY expires_at,rowid").all(now).map(mapBooking);
    },
    async expirePendingBooking(ref, now) {
      return transaction(() => {
        const row = database.prepare("SELECT * FROM bookings WHERE reference=? AND status='pending' AND expires_at IS NOT NULL AND expires_at<=?").get(ref,now);
        if (!row) return false;
        const changed = database.prepare("UPDATE bookings SET status='cancelled',cancel_reason='expired' WHERE id=? AND status='pending' AND expires_at<=?").run(row.id,now).changes;
        if (changed !== 1) return false;
        const released = database.prepare('UPDATE ticket_tiers SET sold=sold-? WHERE id=? AND sold>=?').run(row.quantity,row.tier_id,row.quantity).changes;
        if (released !== 1) throw new Error('Tier inventory is inconsistent during expiry.');
        return mapBooking(database.prepare('SELECT * FROM bookings WHERE id=?').get(row.id));
      });
    },
    async hasActiveWaitlistEntry(tierId,userId) {
      return Boolean(database.prepare("SELECT 1 FROM waitlist_entries WHERE tier_id=? AND user_id=? AND status IN ('waiting','offered') LIMIT 1").get(tierId,userId));
    },
    async saveWaitlistEntry(e) {
      return transaction(() => {
        const duplicate=database.prepare("SELECT 1 FROM waitlist_entries WHERE tier_id=? AND user_id=? AND status IN ('waiting','offered') LIMIT 1").get(e.tierId,e.userId);
        if (duplicate) return false;
        ensureUser.run(e.userId);
        database.prepare("INSERT INTO waitlist_entries (id,tier_id,user_id,quantity,status,created_at) VALUES (?,?,?,?,'waiting',?)").run(e.id,e.tierId,e.userId,e.quantity,e.createdAt);
        return e;
      });
    },
    async getWaitlistEntryById(id) { return mapWaitlistEntry(database.prepare('SELECT * FROM waitlist_entries WHERE id=?').get(id)); },
    async listExpiredWaitlistOffers(now) {
      return database.prepare("SELECT * FROM waitlist_entries WHERE status='offered' AND offer_expires_at<=? ORDER BY offer_expires_at,rowid").all(now).map(mapWaitlistEntry);
    },
    async listWaitlistOffersByUserId(id) {
      return database.prepare("SELECT * FROM waitlist_entries WHERE user_id=? AND status='offered' ORDER BY offer_expires_at,rowid").all(id).map(mapWaitlistEntry);
    },
    async offerNextWaitlistEntry(tierId, now, offerExpiresAt) {
      return transaction(() => {
        const next=database.prepare("SELECT * FROM waitlist_entries WHERE tier_id=? AND status='waiting' ORDER BY created_at,rowid LIMIT 1").get(tierId);
        if (!next) return undefined;
        const reserved=database.prepare('UPDATE ticket_tiers SET sold=sold+1 WHERE id=? AND sold<capacity').run(tierId).changes;
        if (reserved !== 1) return undefined;
        const changed=database.prepare("UPDATE waitlist_entries SET status='offered',offer_expires_at=?,offered_at=? WHERE id=? AND status='waiting'").run(offerExpiresAt,now,next.id).changes;
        if (changed !== 1) throw new Error('Waitlist entry changed while creating an offer.');
        return mapWaitlistEntry(database.prepare('SELECT * FROM waitlist_entries WHERE id=?').get(next.id));
      });
    },
    async expireWaitlistOffer(id, now) {
      return transaction(() => {
        const row=database.prepare("SELECT * FROM waitlist_entries WHERE id=? AND status='offered' AND offer_expires_at<=?").get(id,now);
        if (!row) return false;
        const changed=database.prepare("UPDATE waitlist_entries SET status='expired' WHERE id=? AND status='offered' AND offer_expires_at<=?").run(id,now).changes;
        if (changed !== 1) return false;
        const released=database.prepare('UPDATE ticket_tiers SET sold=sold-? WHERE id=? AND sold>=?').run(row.quantity,row.tier_id,row.quantity).changes;
        if (released !== 1) throw new Error('Tier inventory is inconsistent while expiring an offer.');
        return mapWaitlistEntry(database.prepare('SELECT * FROM waitlist_entries WHERE id=?').get(id));
      });
    },
    async acceptWaitlistOffer(id,userId,booking,now) {
      return transaction(() => {
        const row=database.prepare("SELECT * FROM waitlist_entries WHERE id=? AND user_id=? AND status='offered' AND offer_expires_at>?").get(id,userId,now);
        if (!row) return false;
        const changed=database.prepare("UPDATE waitlist_entries SET status='accepted' WHERE id=? AND user_id=? AND status='offered' AND offer_expires_at>?").run(id,userId,now).changes;
        if (changed !== 1) return false;
        saveBookingRow(booking);
        return booking;
      });
    },
  };
}
