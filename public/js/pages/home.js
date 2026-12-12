import { listEvents } from '../api.js';
import { setupLogoutButton } from '../session.js';
import { el, formatPrice } from '../ui.js';

setupLogoutButton();

const form = document.querySelector('#event-filters');
const searchInput = document.querySelector('#search');
const cityInput = document.querySelector('#city');
const maxPriceInput = document.querySelector('#max-price');
const sortSelect = document.querySelector('#sort');
const eventsList = document.querySelector('#events-list');
const status = document.querySelector('#events-status');

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

async function renderEvents() {
  status.textContent = 'Loading events…';
  eventsList.replaceChildren();

  try {
    const criteria = {
      q: searchInput.value,
      city: cityInput.value,
      sort: sortSelect.value,
    };

    if (maxPriceInput.value !== '') {
      criteria.maxPriceCents = Math.round(Number(maxPriceInput.value) * 100);
    }

    const events = await listEvents(criteria);

    if (events.length === 0) {
      status.textContent = 'No events match those filters.';
      return;
    }

    status.textContent = `${events.length} event${events.length === 1 ? '' : 's'} found.`;

    for (const event of events) {
      const price = event.minPriceCents === null
        ? 'Free'
        : `From ${formatPrice(event.minPriceCents)}`;

      const card = el('article', { className: 'event-card' }, [
        el('p', { className: 'eyebrow' }, event.city),
        el('h2', {}, event.title),
        el('p', {}, event.venue),
        el('p', {}, formatDate(event.startsAt)),
        el('p', { className: 'event-price' }, price),
        el('p', {}, `${event.seatsLeft} seats available`),
        el('a', {
          className: 'button',
          href: `/event.html?id=${encodeURIComponent(event.id)}`,
        }, 'View event and tickets'),
      ]);

      eventsList.append(card);
    }
  } catch {
    status.textContent = 'Could not load events. Please try again.';
  }
}

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', renderEvents);
form.addEventListener('change', renderEvents);
form.addEventListener('reset', () => {
  setTimeout(renderEvents, 0);
});

renderEvents();