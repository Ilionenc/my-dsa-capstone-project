import { addTier, createEvent, publishEvent } from '../api.js';
import { clearSession, getToken, getUser } from '../session.js';

const status = document.querySelector('#organizer-status');
const tools = document.querySelector('#organizer-tools');
const eventForm = document.querySelector('#event-form');
const tierPanel = document.querySelector('#tier-panel');
const tierForm = document.querySelector('#tier-form');
const publishButton = document.querySelector('#publish-button');
const logoutButton = document.querySelector('#logout-button');

let currentEventId;
let tierAdded = false;

function setFormBusy(form, busy) {
  form.querySelector('button[type="submit"]').disabled = busy;
}

function checkOrganizerSession() {
  if (!getToken()) {
    status.textContent = 'Please log in with an organizer account.';
    return false;
  }

  if (getUser()?.role !== 'organizer') {
    status.textContent = 'This dashboard is for organizer accounts.';
    return false;
  }

  tools.hidden = false;
  return true;
}

eventForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!checkOrganizerSession()) return;

  const fields = new FormData(eventForm);
  setFormBusy(eventForm, true);
  status.textContent = 'Creating event…';

  try {
    const createdEvent = await createEvent({
      title: fields.get('title'),
      city: fields.get('city'),
      venue: fields.get('venue'),
      startsAt: new Date(fields.get('startsAt')).toISOString(),
    });

    currentEventId = createdEvent.id;
    tierAdded = false;
    publishButton.disabled = true;
    tierPanel.hidden = false;
    status.textContent = `Draft event created. Add at least one tier before publishing. Event ID: ${currentEventId}`;
  } catch (error) {
    status.textContent = error.message || 'Could not create the event.';
  } finally {
    setFormBusy(eventForm, false);
  }
});

tierForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!checkOrganizerSession() || !currentEventId) return;

  const fields = new FormData(tierForm);
  const priceNaira = Number(fields.get('price'));
  const priceCents = Math.round(priceNaira * 100);
  const capacity = Number(fields.get('capacity'));

  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    status.textContent = 'Enter a valid ticket price.';
    return;
  }

  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    status.textContent = 'Capacity must be a positive whole number.';
    return;
  }

  setFormBusy(tierForm, true);
  status.textContent = 'Adding ticket tier…';

  try {
    await addTier(currentEventId, {
      name: fields.get('name'),
      priceCents,
      capacity,
    });

    tierAdded = true;
    publishButton.disabled = false;
    tierForm.reset();
    status.textContent = 'Tier added. You can add another tier or publish the event.';
  } catch (error) {
    status.textContent = error.message || 'Could not add the ticket tier.';
  } finally {
    setFormBusy(tierForm, false);
  }
});

publishButton.addEventListener('click', async () => {
  if (!checkOrganizerSession() || !currentEventId || !tierAdded) return;

  publishButton.disabled = true;
  status.textContent = 'Publishing event…';

  try {
    const event = await publishEvent(currentEventId);
    status.textContent = `“${event.title}” is now published.`;
  } catch (error) {
    status.textContent = error.message || 'Could not publish the event.';
    publishButton.disabled = false;
  }
});

logoutButton.addEventListener('click', () => {
  clearSession();
  window.location.assign('/login.html');
});

checkOrganizerSession();