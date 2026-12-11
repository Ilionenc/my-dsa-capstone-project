function mapEvent(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    organizerId: row.organizer_id,
    title: row.title,
    city: row.city,
    venue: row.venue,
    startsAt: row.starts_at,
    status: row.status,
  };
}

function mapTier(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    priceCents: row.price_cents,
    capacity: row.capacity,
    sold: row.sold,
  };
}

function mapBooking(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    tierId: row.tier_id,
    quantity: row.quantity,
    amountCents: row.amount_cents,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapUser(row) {
  if (!row) return undefined;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
  };
}


export function createSqliteRepository(database) {
  if (!database || typeof database.prepare !== 'function') {
    throw new TypeError('A SQLite database connection is required.');
  }

  const ensureUser = database.prepare(
    'INSERT OR IGNORE INTO users (id) VALUES (?)',
  );

  const insertUser = database.prepare(`
  INSERT INTO users (id, name, email, password_hash, role)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    email = excluded.email,
    password_hash = excluded.password_hash,
    role = excluded.role
`);

  const insertEvent = database.prepare(`
    INSERT INTO events (id, organizer_id, title, city, venue, starts_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      organizer_id = excluded.organizer_id,
      title = excluded.title,
      city = excluded.city,
      venue = excluded.venue,
      starts_at = excluded.starts_at,
      status = excluded.status
  `);

  const insertTier = database.prepare(`
    INSERT INTO ticket_tiers (id, event_id, name, price_cents, capacity, sold)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      event_id = excluded.event_id,
      name = excluded.name,
      price_cents = excluded.price_cents,
      capacity = excluded.capacity,
      sold = excluded.sold
  `);

  const insertBooking = database.prepare(`
    INSERT INTO bookings
      (id, reference, user_id, tier_id, quantity, amount_cents, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      reference = excluded.reference,
      user_id = excluded.user_id,
      tier_id = excluded.tier_id,
      quantity = excluded.quantity,
      amount_cents = excluded.amount_cents,
      status = excluded.status,
      created_at = excluded.created_at
  `);

  const reserveSeatsStatement = database.prepare(
  'UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity',
);

  return {
    async saveUser(user) {
  insertUser.run(
    user.id,
    user.name ?? null,
    user.email,
    user.passwordHash,
    user.role,
  );
  return user;
},

async getUserByEmail(email) {
  return mapUser(database.prepare(
    'SELECT * FROM users WHERE email = ?',
  ).get(email));
},

async getUserById(id) {
  return mapUser(database.prepare(
    'SELECT * FROM users WHERE id = ?',
  ).get(id));
},
    async saveEvent(event) {
      if (event.organizerId) ensureUser.run(event.organizerId);
      insertEvent.run(
        event.id,
        event.organizerId,
        event.title,
        event.city,
        event.venue,
        event.startsAt,
        event.status,
      );
      return event;
    },

    async getEventById(id) {
      return mapEvent(database.prepare(
        'SELECT * FROM events WHERE id = ?',
      ).get(id));
    },

    async listEvents() {
      return database.prepare('SELECT * FROM events ORDER BY rowid').all().map(mapEvent);
    },


    async reserveSeats(tierId, quantity) {
      const result = reserveSeatsStatement.run(quantity, tierId, quantity);
        return result.changes === 1;
    },


    async saveTier(tier) {
      insertTier.run(
        tier.id,
        tier.eventId,
        tier.name,
        tier.priceCents,
        tier.capacity,
        tier.sold,
      );
      return tier;
    },

    async getTierById(id) {
      return mapTier(database.prepare(
        'SELECT * FROM ticket_tiers WHERE id = ?',
      ).get(id));
    },

    async listTiersByEventId(eventId) {
      return database.prepare(
        'SELECT * FROM ticket_tiers WHERE event_id = ? ORDER BY rowid',
      ).all(eventId).map(mapTier);
    },

    async saveBooking(booking) {
      ensureUser.run(booking.userId);
      insertBooking.run(
        booking.id,
        booking.reference,
        booking.userId,
        booking.tierId,
        booking.quantity,
        booking.amountCents,
        booking.status,
        booking.createdAt,
      );
      return booking;
    },

    async getBookingById(id) {
      return mapBooking(database.prepare(
        'SELECT * FROM bookings WHERE id = ?',
      ).get(id));
    },

    async getBookingByReference(reference) {
      return mapBooking(database.prepare(
        'SELECT * FROM bookings WHERE reference = ?',
      ).get(reference));
    },

    async listBookings() {
      return database.prepare('SELECT * FROM bookings ORDER BY rowid').all().map(mapBooking);
    },

    async listBookingsByUserId(userId) {
      return database.prepare(
        'SELECT * FROM bookings WHERE user_id = ? ORDER BY rowid',
       ).all(userId).map(mapBooking);
    },

  };
}