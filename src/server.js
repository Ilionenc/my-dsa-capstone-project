import { createServer } from 'node:http';
import { config } from './config.js';
import { createApp } from './http/app.js';
import { createMemoryRepository } from './repositories/memory.js';
import { createEventService } from './services/eventService.js';
import { createBookingService } from './services/bookingService.js';
import { createMockPaymentGateway } from './lib/mockPaymentGateway.js';

const repository = createMemoryRepository();
const paymentGateway = createMockPaymentGateway();

const eventService = createEventService(repository);
const bookingService = createBookingService(repository, paymentGateway);

const app = createApp({ eventService, bookingService });
const server = createServer(app);

server.listen(config.port, () => {
  console.log(`Event Ticketing server listening on http://localhost:${config.port}`);
});