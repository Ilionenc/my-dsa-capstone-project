import {
  acceptWaitlistOffer,
  cancellationQuote,
  cancelBooking,
  listBookings,
  listWaitlistOffers,
  getTicketCode,
  pay,
} from '../api.js';
import { getToken, getUser, setupLogoutButton } from '../session.js';
import { el, formatPrice } from '../ui.js';

const status = document.querySelector('#tickets-status');
const ticketsList = document.querySelector('#tickets-list');
const offersStatus = document.querySelector('#offers-status');
const offersList = document.querySelector('#offers-list');
let offerTimer;

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

async function renderBookings(bookings) {
  ticketsList.replaceChildren();
  if (bookings.length === 0) {
    status.textContent = 'You do not have any bookings yet.';
    return;
  }
  status.textContent = bookings.length + ' booking' + (bookings.length === 1 ? '' : 's') + ' found.';

  for (const booking of bookings) {
    const children = [
      el('h2', {}, 'Booking ' + booking.reference),
      el('p', {}, booking.quantity + ' ticket' + (booking.quantity === 1 ? '' : 's')),
      el('p', { className: 'event-price' }, formatPrice(booking.amountCents)),
      el('p', {}, 'Status: ' + booking.status),
      el('p', {}, 'Created: ' + formatDate(booking.createdAt)),
    ];

    if (booking.status === 'paid' || booking.status === 'checked_in') {
      const qrStatus = el('p', { role: 'status' }, 'Preparing your ticket code…');
      const ticketCodeText = el('code', {}, '');
      const canvas = el('canvas', { 'aria-label': 'Ticket QR code for booking ' + booking.reference });
      children.push(el('section', { className: 'ticket-qr' }, [
        el('h3', {}, 'Entry ticket'), canvas, qrStatus,
        el('p', {}, ['Ticket code: ', ticketCodeText]),
      ]));
      try {
        const result = await getTicketCode(booking.reference);
        ticketCodeText.textContent = result.ticketCode;
        try {
          const encoder = await import('../qr.js');
          const render = encoder.toCanvas ?? encoder.default?.toCanvas ?? encoder.QRCode?.toCanvas;
          if (typeof render !== 'function') throw new Error('QR module has no toCanvas function.');
          await render(canvas, result.ticketCode);
          qrStatus.textContent = 'Show this QR code to staff at the event.';
        } catch {
          qrStatus.textContent = 'Ticket code is ready. QR encoder file public/js/qr.js is unavailable.';
          canvas.hidden = true;
        }
      } catch (error) {
        qrStatus.textContent = error.message || 'Could not load the ticket code.';
        canvas.hidden = true;
      }
    }

    if (booking.status === 'pending') {
      const paymentOptionId = 'payment-option-' + booking.id;
      const paymentStatus = el('p', { role: 'status', 'aria-live': 'polite' }, '');
      const paymentSelect = el('select', {
        id: paymentOptionId,
        name: 'paymentToken',
        required: true,
      }, [
        el('option', { value: 'tok_success' }, 'Successful mock payment'),
        el('option', { value: 'tok_declined' }, 'Declined mock payment'),
      ]);
      const payButton = el('button', {
        type: 'submit',
        className: 'button',
      }, 'Pay now');
      const paymentForm = el('form', {
        className: 'payment-form',
        onsubmit: async (event) => {
          event.preventDefault();
          payButton.disabled = true;
          paymentStatus.textContent = 'Processing mock payment…';
          try {
            const paidBooking = await pay(booking.reference, paymentSelect.value);
            await loadBookings();
            status.textContent = 'Payment successful. Booking '
              + paidBooking.reference + ' is confirmed.';
          } catch (error) {
            paymentStatus.textContent = error.code === 'PAYMENT_DECLINED'
              ? 'Payment was declined. Choose the successful mock payment option and try again.'
              : error.message || 'Could not complete payment. Please try again.';
            payButton.disabled = false;
          }
        },
      }, [
        el('div', { className: 'field' }, [
          el('label', { htmlFor: paymentOptionId }, 'Mock payment option'),
          paymentSelect,
        ]),
        payButton,
        paymentStatus,
      ]);
      children.push(paymentForm);
    }
    if (booking.status === 'pending' || booking.status === 'paid') {
      const cancelButton = el('button', {
        type: 'button',
        className: 'button button-secondary',
        onclick: async () => {
          cancelButton.disabled = true;
          try {
            const quote = await cancellationQuote(booking.reference);
            const confirmation = 'Cancel this booking? Refund: ' + formatPrice(quote.refundCents) + '. Continue?';
            if (!window.confirm(confirmation)) {
              cancelButton.disabled = false;
              return;
            }
            await cancelBooking(booking.reference);
            status.textContent = 'Booking cancelled. Refund: ' + formatPrice(quote.refundCents) + '.';
            await loadBookings();
          } catch (error) {
            status.textContent = error.message || 'Could not cancel this booking.';
            cancelButton.disabled = false;
          }
        },
      }, 'Cancel booking');
      children.push(cancelButton);
    }
    ticketsList.append(el('article', { className: 'event-card' }, children));
  }
}

function renderOffers(offers) {
  offersList.replaceChildren();
  if (offers.length === 0) {
    offersStatus.textContent = 'You have no active waitlist offers.';
    return;
  }
  offersStatus.textContent = offers.length + ' active offer' + (offers.length === 1 ? '' : 's') + '.';
  offerTimers.length = 0;
  for (const offer of offers) {
    const countdown = el('strong', { role: 'timer', 'aria-live': 'off' }, '');
    const acceptButton = el('button', {
      type: 'button',
      className: 'button',
      onclick: async () => {
        acceptButton.disabled = true;
        try {
          const booking = await acceptWaitlistOffer(offer.id);
          offersStatus.textContent = 'Offer accepted. Booking ' + booking.reference + ' is now pending payment.';
          await loadBookings();
        } catch (error) {
          offersStatus.textContent = error.code === 'OFFER_EXPIRED'
            ? 'This offer expired and has passed to the next person.'
            : error.message || 'Could not accept this offer.';
          await loadBookings();
        }
      },
    }, 'Accept offer');
    offersList.append(el('article', { className: 'event-card' }, [
      el('h2', {}, offer.eventTitle),
      el('p', {}, offer.quantity + ' seat offered in ' + offer.tierName),
      el('p', {}, ['Offer expires in: ', countdown]),
      acceptButton,
    ]));
    let expiryRefreshQueued = false;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((Date.parse(offer.expiresAt) - Date.now()) / 1000));
      countdown.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      acceptButton.disabled = seconds === 0;
      if (seconds === 0 && !expiryRefreshQueued) {
        expiryRefreshQueued = true;
        window.setTimeout(() => void loadBookings(), 0);
      }
    };
    update();
    offerTimers.push(update);
  }
}

const offerTimers = [];
async function loadBookings() {
  if (!getToken()) {
    status.textContent = 'Please log in to view your tickets.';
    offersStatus.textContent = 'Log in as an attendee to see waitlist offers.';
    return;
  }
  if (getUser()?.role !== 'attendee') {
    status.textContent = 'My Tickets is available to attendee accounts.';
    offersStatus.textContent = '';
    return;
  }
  status.textContent = 'Loading your tickets…';
  offersStatus.textContent = 'Loading your waitlist offers…';
  try {
    const [bookings, offers] = await Promise.all([listBookings(), listWaitlistOffers()]);
    await renderBookings(bookings);
    renderOffers(offers);
    clearInterval(offerTimer);
    offerTimer = setInterval(() => offerTimers.forEach((update) => update()), 1000);
  } catch (error) {
    status.textContent = error.message || 'Could not load your tickets.';
    offersStatus.textContent = '';
  }
}

setupLogoutButton();
loadBookings();
