import { listBookings } from '../api.js';
import { clearSession, getToken, getUser } from '../session.js';
import { el, formatPrice } from '../ui.js';

const status = document.querySelector('#tickets-status');
const ticketsList = document.querySelector('#tickets-list');
const logoutButton = document.querySelector('#logout-button');

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function renderBookings(bookings) {
  ticketsList.replaceChildren();

  if (bookings.length === 0) {
    status.textContent = 'You do not have any bookings yet.';
    return;
  }

  status.textContent = `${bookings.length} booking${bookings.length === 1 ? '' : 's'} found.`;

  for (const booking of bookings) {
    ticketsList.append(
      el('article', { className: 'event-card' }, [
        el('h2', {}, `Booking ${booking.reference}`),
        el('p', {}, `${booking.quantity} ticket${booking.quantity === 1 ? '' : 's'}`),
        el('p', { className: 'event-price' }, formatPrice(booking.amountCents)),
        el('p', {}, `Status: ${booking.status}`),
        el('p', {}, `Created: ${formatDate(booking.createdAt)}`),
      ]),
    );
  }
}

async function loadBookings() {
  if (!getToken()) {
    status.textContent = 'Please log in to view your tickets.';
    return;
  }

  const user = getUser();
  if (user?.role !== 'attendee') {
    status.textContent = 'My Tickets is available to attendee accounts.';
    return;
  }

  status.textContent = 'Loading your tickets…';

  try {
    const bookings = await listBookings();
    renderBookings(bookings);
  } catch (error) {
    status.textContent = error.message || 'Could not load your tickets.';
  }
}

logoutButton.addEventListener('click', () => {
  clearSession();
  window.location.assign('/login.html');
});

loadBookings();