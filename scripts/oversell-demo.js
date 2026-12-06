import { openDatabase } from '../src/db/connection.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createMockPaymentGateway } from '../src/lib/mockPaymentGateway.js';

const database = openDatabase();

try {
  const repository = createSqliteRepository(database);
  const eventService = createEventService(repository);
  const bookingService = createBookingService(
    repository,
    createMockPaymentGateway(),
  );

  const event = await eventService.createEvent({
    organizerId: 'oversell-demo-organizer',
    title: 'Oversell Race Demo',
    city: 'Lagos',
    venue: 'Demo Hall',
    startsAt: '2027-06-02T17:00:00Z',
  });

  const tier = await eventService.addTier(event.id, {
    name: 'Last Seat',
    priceCents: 10000,
    capacity: 1,
  });

  await eventService.publishEvent(event.id);

  const results = await Promise.allSettled(
    Array.from({ length: 50 }, (_, index) =>
      bookingService.bookTickets(tier.id, `oversell-attendee-${index + 1}`, 1),
    ),
  );

  const successfulBookings = results
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value);

  const seatsBooked = successfulBookings.reduce(
    (total, booking) => total + booking.quantity,
    0,
  );

  const storedTier = await repository.getTierById(tier.id);

  console.log(`Booking requests: ${results.length}`);
  console.log(`Successful bookings: ${successfulBookings.length}`);
  console.log(`Seats in successful bookings: ${seatsBooked}`);
  console.log(`Tier sold counter in SQLite: ${storedTier.sold}`);
} finally {
  database.close();
}