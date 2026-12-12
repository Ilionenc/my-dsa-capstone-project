import { createBooking, getEvent, joinWaitlist, pay } from '../api.js';
import { setupLogoutButton } from '../session.js';
import { el, formatPrice } from '../ui.js';

setupLogoutButton();

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');
const eventStatus = document.querySelector('#event-status');
const eventDetails = document.querySelector('#event-details');
const tiersList = document.querySelector('#ticket-tiers');
const bookingForm = document.querySelector('#booking-form');
const tierSelect = document.querySelector('#tier');
const quantityInput = document.querySelector('#quantity');
const bookButton = document.querySelector('#book-button');
const checkout = document.querySelector('#checkout');
const bookingSummary = document.querySelector('#booking-summary');
const countdown = document.querySelector('#countdown');
const paymentStatus = document.querySelector('#payment-status');
const paymentForm = document.querySelector('#payment-form');
const paymentButton = paymentForm.querySelector('button[type="submit"]');

let eventData;
let currentBooking;
let holdUntil;
let countdownTimer;

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'full', timeStyle: 'short' })
    .format(new Date(value));
}

function selectedTier() {
  return eventData.tiers.find((tier) => tier.id === tierSelect.value);
}

function updateQuantityLimit() {
  const tier = selectedTier();
  if (!tier || tier.seatsLeft <= 0) {
    quantityInput.max = '1';
    quantityInput.value = '1';
    bookButton.disabled = true;
    return;
  }
  const maxQuantity = Math.min(10, tier.seatsLeft);
  quantityInput.max = String(maxQuantity);
  if (Number(quantityInput.value) > maxQuantity) quantityInput.value = String(maxQuantity);
  bookButton.disabled = false;
}

function renderEvent() {
  document.title = eventData.title + ' | Event Tickets';
  eventDetails.replaceChildren(
    el('p', { className: 'eyebrow' }, eventData.city),
    el('h1', {}, eventData.title),
    el('p', {}, eventData.venue),
    el('p', {}, formatDate(eventData.startsAt)),
  );

  tiersList.replaceChildren(
    el('h2', {}, 'Ticket tiers'),
    ...eventData.tiers.map((tier) => {
      const isSoldOut = tier.seatsLeft === 0;
      const children = [
        el('h3', {}, tier.name),
        el('p', { className: 'event-price' }, formatPrice(tier.priceCents)),
        el('p', {}, isSoldOut ? 'Sold out' : tier.seatsLeft + ' seats left'),
      ];
      if (isSoldOut) {
        const joinButton = el('button', {
          type: 'button',
          className: 'button button-secondary',
          onclick: async () => {
            joinButton.disabled = true;
            eventStatus.textContent = 'Joining the waitlist…';
            try {
              await joinWaitlist(tier.id);
              eventStatus.textContent = 'You joined the waitlist for ' + tier.name + '.';
            } catch (error) {
              eventStatus.textContent = error.code === 'UNAUTHENTICATED'
                ? 'Log in as an attendee to join the waitlist.'
                : error.message || 'Could not join the waitlist.';
              joinButton.disabled = false;
            }
          },
        }, 'Join waitlist');
        children.push(joinButton);
      }
      return el('article', {
        className: 'tier-card' + (isSoldOut ? ' tier-sold-out' : ''),
      }, children);
    }),
  );

  tierSelect.replaceChildren(
    el('option', { value: '', disabled: true, selected: true }, 'Choose a tier'),
    ...eventData.tiers.map((tier) => {
      const soldOut = tier.seatsLeft === 0;
      return el('option', { value: tier.id, disabled: soldOut },
        tier.name + ' — ' + formatPrice(tier.priceCents)
          + (soldOut ? ' — Sold out' : ' — ' + tier.seatsLeft + ' left'));
    }),
  );

  eventStatus.textContent = eventData.tiers.every((tier) => tier.seatsLeft === 0)
    ? 'All ticket tiers are sold out.'
    : '';
  updateQuantityLimit();
}

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((holdUntil - Date.now()) / 1000));
  countdown.textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  if (remaining === 0) {
    clearInterval(countdownTimer);
    paymentStatus.textContent = 'Your ticket hold expired. Please start a new booking.';
    paymentButton.disabled = true;
  }
}

async function loadEvent() {
  if (!eventId) {
    eventStatus.textContent = 'No event was selected.';
    bookingForm.hidden = true;
    return;
  }
  try {
    eventData = await getEvent(eventId);
    renderEvent();
  } catch {
    eventStatus.textContent = 'This event could not be found.';
    bookingForm.hidden = true;
  }
}

tierSelect.addEventListener('change', updateQuantityLimit);

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const tier = selectedTier();
  const quantity = Number(quantityInput.value);
  if (!tier || tier.seatsLeft === 0) {
    eventStatus.textContent = 'Choose a ticket tier with seats available.';
    return;
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10 || quantity > tier.seatsLeft) {
    eventStatus.textContent = 'Choose a whole-number quantity within available seats (maximum 10).';
    return;
  }

  bookButton.disabled = true;
  eventStatus.textContent = 'Creating your booking…';
  try {
    currentBooking = await createBooking({ tierId: tier.id, quantity });
    eventData = await getEvent(eventId);
    renderEvent();
    holdUntil = currentBooking.expiresAt
      ? Date.parse(currentBooking.expiresAt)
      : Date.now() + 10 * 60 * 1000;
    bookingSummary.textContent = quantity + ' × ' + tier.name + ' — '
      + formatPrice(currentBooking.amountCents) + '. Reference: ' + currentBooking.reference;
    checkout.hidden = false;
    paymentStatus.textContent = '';
    paymentButton.disabled = false;
    updateCountdown();
    countdownTimer = setInterval(updateCountdown, 1000);
    eventStatus.textContent = 'Booking created. Complete payment before the hold expires.';
  } catch (error) {
    eventStatus.textContent = error.code === 'SOLD_OUT'
      ? 'Not enough seats are available. Choose another tier or quantity.'
      : error.message || 'Could not create the booking. Please try again.';
    bookButton.disabled = false;
  }
});

paymentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!currentBooking || Date.now() >= holdUntil) {
    paymentStatus.textContent = 'Your ticket hold expired. Please start a new booking.';
    paymentButton.disabled = true;
    return;
  }
  const paymentToken = document.querySelector('#payment-token').value;
  paymentButton.disabled = true;
  paymentStatus.textContent = 'Processing mock payment…';
  try {
    const paidBooking = await pay(currentBooking.reference, paymentToken);
    currentBooking = paidBooking;
    clearInterval(countdownTimer);
    countdown.textContent = 'Paid';
    paymentStatus.textContent = 'Payment successful. Booking ' + paidBooking.reference + ' is confirmed.';
  } catch (error) {
    paymentStatus.textContent = error.code === 'PAYMENT_DECLINED'
      ? 'Payment was declined. Choose the successful mock payment option and try again.'
      : error.message || 'Could not complete payment. Please try again.';
    paymentButton.disabled = false;
  }
});

loadEvent();
