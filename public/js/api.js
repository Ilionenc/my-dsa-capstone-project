import { getToken } from './session.js';

async function request(path, { method = 'GET', body } = {}) {
  const headers = { accept: 'application/json' };
  const token = getToken();

  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  const options = { method, headers };

  if (body !== undefined) {
    headers['content-type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error?.message ?? 'The request failed.');
    error.code = data.error?.code ?? 'REQUEST_FAILED';
    error.status = response.status;
    for (const [key, value] of Object.entries(data.error ?? {})) {
      if (!['code', 'message'].includes(key)) error[key] = value;
    }
    throw error;
  }

  return data;
}

export function signup(details) {
  return request('/api/auth/signup', { method: 'POST', body: details });
}

export function login(credentials) {
  return request('/api/auth/login', { method: 'POST', body: credentials });
}

export function getMe() {
  return request('/api/auth/me');
}

export function listEvents(criteria = {}) {
  const query = new URLSearchParams();

  for (const key of ['q', 'city', 'from', 'to', 'maxPriceCents', 'onlyAvailable']) {
    if (criteria[key] !== undefined && criteria[key] !== '') {
      query.set(key, String(criteria[key]));
    }
  }

  query.set('sortBy', criteria.sortBy ?? criteria.sort ?? 'date');
  return request(`/api/events?${query}`);
}

export function getEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}`);
}

export function createBooking({ tierId, quantity }) {
  return request('/api/bookings', {
    method: 'POST',
    body: { tierId, quantity },
  });
}

export function pay(reference, paymentToken) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/pay`, {
    method: 'POST',
    body: { paymentToken },
  });
}

export function listBookings() {
  return request('/api/bookings');
}

export function getTicketCode(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/ticket-code`);
}

export function checkInTicket({ ticketCode, eventId }) {
  return request('/api/checkin', { method: 'POST', body: { ticketCode, eventId } });
}

export function getBooking(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}`);
}

export function cancelBooking(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/cancel`, {
    method: 'POST',
    body: {},
  });
}

export function createEvent(details) {
  return request('/api/events', { method: 'POST', body: details });
}

export function addTier(eventId, details) {
  return request(`/api/events/${encodeURIComponent(eventId)}/tiers`, {
    method: 'POST',
    body: details,
  });
}

export function publishEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/publish`, {
    method: 'POST',
    body: {},
  });
}

export function unpublishEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/unpublish`, {
    method: 'POST',
    body: {},
  });
}

export function cancellationQuote(reference) {
  return request('/api/bookings/' + encodeURIComponent(reference) + '/cancel-quote');
}

export function joinWaitlist(tierId) {
  return request('/api/waitlist', {
    method: 'POST',
    body: { tierId },
  });
}

export function listWaitlistOffers() {
  return request('/api/waitlist/offers');
}

export function acceptWaitlistOffer(offerId) {
  return request('/api/waitlist/' + encodeURIComponent(offerId) + '/accept', {
    method: 'POST',
    body: {},
  });
}
