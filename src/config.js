const parsedPort = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
  throw new Error('PORT must be a whole number between 1 and 65535.');
}

function positiveDuration(value, fallback, name) {
  const duration = Number(value ?? fallback);
  if (!Number.isSafeInteger(duration) || duration < 1) {
    throw new Error(`${name} must be a positive whole number of milliseconds.`);
  }
  return duration;
}

export const config = {
  port: parsedPort,
  bookingHoldMs: positiveDuration(process.env.BOOKING_HOLD_MS, 10 * 60 * 1000, 'BOOKING_HOLD_MS'),
  waitlistOfferMs: positiveDuration(process.env.WAITLIST_OFFER_MS, 5 * 60 * 1000, 'WAITLIST_OFFER_MS'),
  maintenanceIntervalMs: positiveDuration(process.env.MAINTENANCE_INTERVAL_MS, 15 * 1000, 'MAINTENANCE_INTERVAL_MS'),
  loginRateLimit: positiveDuration(process.env.LOGIN_RATE_LIMIT, 10, 'LOGIN_RATE_LIMIT'),
  checkinRateLimit: positiveDuration(process.env.CHECKIN_RATE_LIMIT, 20, 'CHECKIN_RATE_LIMIT'),
  rateLimitWindowMs: positiveDuration(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000, 'RATE_LIMIT_WINDOW_MS'),
};
