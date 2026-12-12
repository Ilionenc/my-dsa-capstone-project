import { access, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRouter } from './router.js';
import { DomainError } from '../domain/errors.js';
import { registerAuthRoutes } from '../routes/auth.js';
import { requireUser, requireRole } from './guards.js';
import { securityHeaders } from './securityHeaders.js';
import { createRateLimiter } from '../lib/rateLimit.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const publicRoot = path.join(projectRoot, 'public');

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new DomainError('PAYLOAD_TOO_LARGE', 'Request body is too large.');
  }
  if (!body) return undefined;
  try { return JSON.parse(body); }
  catch { throw new DomainError('BAD_JSON', 'Request body must be valid JSON.'); }
}

async function serveStaticFile(requestPath, response) {
  let decodedPath;
  try { decodedPath = decodeURIComponent(requestPath); }
  catch { return false; }

  const relativePath = decodedPath.replace(/^\/+/, '');
  const requestedPath = path.resolve(publicRoot, relativePath || 'index.html');
  if (requestedPath !== publicRoot && !requestedPath.startsWith(publicRoot + path.sep)) return false;

  try {
    const [publicRealPath, fileRealPath] = await Promise.all([realpath(publicRoot), realpath(requestedPath)]);
    if (fileRealPath !== publicRealPath && !fileRealPath.startsWith(publicRealPath + path.sep)) return false;
    await access(fileRealPath);
    const content = await readFile(fileRealPath);
    const contentTypes = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
    };
    response.writeHead(200, {
      'content-type': contentTypes[path.extname(fileRealPath).toLowerCase()] ?? 'application/octet-stream',
    });
    response.end(content);
    return true;
  } catch {
    return false;
  }
}

export function createApp({ eventService, bookingService, authService, waitlistService, checkinService,
  loginRateLimit = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 }),
  checkinRateLimit = createRateLimiter({ limit: 20, windowMs: 15 * 60 * 1000 }),
} = {}) {
  const router = createRouter();

  router.add('GET', '/health', () => ({ statusCode: 200, body: { status: 'ok' } }));
  registerAuthRoutes(router, authService);

  router.add('POST', '/api/events', async (request, body) => {
    const user = requireRole(requireUser(request), 'organizer');
    return { statusCode: 201, body: await eventService.createEvent(body, user.id) };
  });
  router.add('POST', '/api/events/:id/tiers', async (request, body, params) => {
    const user = requireRole(requireUser(request), 'organizer');
    return { statusCode: 201, body: await eventService.addTier(params.id, user.id, body) };
  });
  router.add('POST', '/api/events/:id/publish', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'organizer');
    return { statusCode: 200, body: await eventService.publishEvent(params.id, user.id) };
  });
  router.add('POST', '/api/events/:id/unpublish', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'organizer');
    return { statusCode: 200, body: await eventService.unpublishEvent(params.id, user.id) };
  });
  router.add('GET', '/api/events/:id', async (_request, _body, params) => ({
    statusCode: 200,
    body: await eventService.getEvent(params.id),
  }));
  router.add('GET', '/api/events', async (request) => {
    const query = new URL(request.url, 'http://localhost').searchParams;
    const criteria = {};
    for (const key of ['q', 'city', 'from', 'to']) {
      if (query.has(key)) criteria[key] = query.get(key);
    }
    if (query.has('maxPriceCents')) {
      const rawPrice = query.get('maxPriceCents');
      criteria.maxPriceCents = Number(rawPrice);
      if (rawPrice.trim() === '' || !Number.isSafeInteger(criteria.maxPriceCents)) {
        throw new DomainError('VALIDATION', 'maxPriceCents must be a whole number of cents');
      }
    }
    if (query.has('onlyAvailable')) {
      const value = query.get('onlyAvailable');
      if (value !== 'true' && value !== 'false') {
        throw new DomainError('VALIDATION', 'onlyAvailable must be true or false');
      }
      criteria.onlyAvailable = value === 'true';
    }
    return {
      statusCode: 200,
      body: await eventService.listEvents(criteria, query.get('sortBy') ?? 'date'),
    };
  });

  router.add('POST', '/api/bookings', async (request, body) => {
    const user = requireRole(requireUser(request), 'attendee');
    return {
      statusCode: 201,
      body: await bookingService.bookTickets(body?.tierId, user.id, body?.quantity),
    };
  });
  router.add('GET', '/api/bookings', async (request) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await bookingService.listBookings(user.id) };
  });
  router.add('GET', '/api/bookings/:reference/ticket-code', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await checkinService.issueTicketCode(params.reference, user.id) };
  });
  router.add('GET', '/api/bookings/:reference/cancel-quote', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await bookingService.getCancellationQuote(params.reference, user.id) };
  });
  router.add('GET', '/api/bookings/:reference', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await bookingService.getBooking(params.reference, user.id) };
  });
  router.add('POST', '/api/bookings/:reference/pay', async (request, body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    const paymentToken = body?.paymentToken;
    if (paymentToken !== undefined && !['tok_success', 'tok_declined'].includes(paymentToken)) {
      throw new DomainError('VALIDATION', 'paymentToken is not valid');
    }
    return {
      statusCode: 200,
      body: await bookingService.payBooking(params.reference, user.id, {
        decline: paymentToken === 'tok_declined' || body?.decline === true,
      }),
    };
  });
  router.add('POST', '/api/bookings/:reference/cancel', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await bookingService.cancelBooking(params.reference, user.id) };
  });

  router.add('POST', '/api/waitlist', async (request, body) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 201, body: await waitlistService.join(body?.tierId, user.id) };
  });
  router.add('GET', '/api/waitlist/offers', async (request) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await waitlistService.listOffers(user.id) };
  });
  router.add('POST', '/api/waitlist/:offerId/accept', async (request, _body, params) => {
    const user = requireRole(requireUser(request), 'attendee');
    return { statusCode: 200, body: await waitlistService.acceptOffer(params.offerId, user.id) };
  });

  router.add('POST', '/api/checkin', async (request, body) => {
    requireRole(requireUser(request), 'staff');
    return { statusCode: 200, body: await checkinService.checkIn(body?.ticketCode, body?.eventId) };
  });

  return async function app(request, response) {
    for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value);
    try {
      const url = new URL(request.url, 'http://localhost');
      const ip = request.socket?.remoteAddress ?? 'unknown';
      if (request.method === 'POST' && url.pathname === '/api/auth/login' && !loginRateLimit(ip)) {
        sendJson(response, 429, { error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Try again later.' } });
        return;
      }
      if (request.method === 'POST' && url.pathname === '/api/checkin' && !checkinRateLimit(ip)) {
        sendJson(response, 429, { error: { code: 'RATE_LIMITED', message: 'Too many check-in attempts. Try again later.' } });
        return;
      }
      const match = router.match(request.method, url.pathname);
      const body = ['POST', 'PUT', 'PATCH'].includes(request.method)
        ? await readJsonBody(request)
        : undefined;
      if (match) {
        const result = await match.handler(request, body, match.params);
        sendJson(response, result.statusCode ?? 200, result.body ?? {});
        return;
      }
      if (url.pathname.startsWith('/api/')) {
        sendJson(response, 404, { error: { code: 'NOT_FOUND', message: 'API route not found.' } });
        return;
      }
      if (!await serveStaticFile(url.pathname, response)) {
        sendJson(response, 404, { error: { code: 'NOT_FOUND', message: 'File not found.' } });
      }
    } catch (error) {
      const statusByCode = {
        BAD_JSON: 400, INVALID_JSON: 400, VALIDATION: 400, PAYLOAD_TOO_LARGE: 413,
        UNAUTHENTICATED: 401, INVALID_CREDENTIALS: 401, FORBIDDEN: 403, NOT_FOUND: 404,
        PAYMENT_DECLINED: 402, EMAIL_TAKEN: 409, SOLD_OUT: 409, INVALID_STATE: 409,
        INVALID_TRANSITION: 409, EVENT_STARTED: 409, BOOKING_EXPIRED: 409,
        NOT_SOLD_OUT: 409, ALREADY_ON_WAITLIST: 409, OFFER_EXPIRED: 409,
        REFUND_FAILED: 502, INVALID: 400, DUPLICATE_SCAN: 409, WRONG_EVENT: 409, RATE_LIMITED: 429,
      };
      const statusCode = statusByCode[error.code] ?? 500;
      sendJson(response, statusCode, {
        error: {
          code: error.code ?? 'INTERNAL_ERROR',
          message: statusCode === 500 ? 'Internal server error.' : error.message,
          ...(error.details && Object.keys(error.details).length > 0 ? error.details : {}),
        },
      });
    }
  };
}
