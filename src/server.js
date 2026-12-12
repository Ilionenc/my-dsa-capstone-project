import { createServer } from 'node:http';
import { config } from './config.js';
import { createApp } from './http/app.js';
import { openDatabase } from './db/connection.js';
import { createSqliteRepository } from './repositories/sqlite.js';
import { createEventService } from './services/eventService.js';
import { createBookingService } from './services/bookingService.js';
import { createSeatService } from './services/seatService.js';
import { createWaitlistService } from './services/waitlistService.js';
import { createMaintenanceJob } from './jobs/maintenance.js';
import { createMockPaymentGateway } from './lib/mockPaymentGateway.js';
import { createAuthService } from './services/authService.js';
import { systemClock } from './lib/clock.js';
import { createCheckinService } from './services/checkinService.js';
import { createRateLimiter } from './lib/rateLimit.js';

const database = openDatabase();
const repository = createSqliteRepository(database);
const paymentGateway = createMockPaymentGateway();
const seatService = createSeatService(repository, {
  clock: systemClock,
  offerDurationMs: config.waitlistOfferMs,
});
const waitlistService = createWaitlistService(repository, seatService, {
  clock: systemClock,
  offerDurationMs: config.waitlistOfferMs,
  bookingHoldMs: config.bookingHoldMs,
});
const eventService = createEventService(repository);
const bookingService = createBookingService(repository, paymentGateway, {
  clock: systemClock,
  bookingHoldMs: config.bookingHoldMs,
  seatService,
});
const maintenance = createMaintenanceJob({
  repository, seatService, waitlistService, clock: systemClock,
});

const checkinService = createCheckinService(repository, { clock: systemClock });
const app = createApp({
  eventService, bookingService, authService: createAuthService(repository), waitlistService, checkinService,
  loginRateLimit: createRateLimiter({ limit: config.loginRateLimit, windowMs: config.rateLimitWindowMs }),
  checkinRateLimit: createRateLimiter({ limit: config.checkinRateLimit, windowMs: config.rateLimitWindowMs }),
});
const server = createServer(app);
let maintenanceRunning = false;

async function runMaintenance() {
  if (maintenanceRunning) return;
  maintenanceRunning = true;
  try {
    await maintenance.run();
  } catch (error) {
    console.error('Maintenance job failed:', error.message);
  } finally {
    maintenanceRunning = false;
  }
}

const maintenanceTimer = setInterval(runMaintenance, config.maintenanceIntervalMs);
maintenanceTimer.unref();

server.listen(config.port, () => {
  console.log('Event Ticketing server listening on http://localhost:' + config.port);
  void runMaintenance();
});
