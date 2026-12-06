import { openDatabase } from '../src/db/connection.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';

const database = openDatabase();

try {
  const existing = database.prepare(
    'SELECT COUNT(*) AS count FROM events',
  ).get();

  if (existing.count > 0) {
    console.log('Database already has events; seed skipped.');
  } else {
    const repository = createSqliteRepository(database);
    const eventService = createEventService(repository);

    const event = await eventService.createEvent({
      organizerId: 'seed-organizer',
      title: 'Capstone Demo Night',
      city: 'Lagos',
      venue: 'Community Hall',
      startsAt: '2027-06-01T17:00:00Z',
    });

    await eventService.addTier(event.id, {
      name: 'General',
      priceCents: 25000,
      capacity: 100,
    });

    await eventService.publishEvent(event.id);
    console.log(`Seeded event: ${event.title} (${event.id})`);
  }
} finally {
  database.close();
}