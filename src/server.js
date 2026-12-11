import { createServer } from 'node:http';
import { config } from './config.js';
import { createApp } from './http/app.js';
import { openDatabase } from './db/connection.js';
import { createSqliteRepository } from './repositories/sqlite.js';
import { createEventService } from './services/eventService.js';
import { createBookingService } from './services/bookingService.js';
import { createMockPaymentGateway } from './lib/mockPaymentGateway.js';
import { createAuthService } from './services/authService.js';

const database = openDatabase();
const repository = createSqliteRepository(database);
const paymentGateway = createMockPaymentGateway();

const eventService = createEventService(repository);
const bookingService = createBookingService(repository, paymentGateway);
const authService = createAuthService(repository);

const app = createApp({ eventService, bookingService, authService });
const server = createServer(app);

server.listen(config.port, () => {
  console.log(`Event Ticketing server listening on http://localhost:${config.port}`);
});