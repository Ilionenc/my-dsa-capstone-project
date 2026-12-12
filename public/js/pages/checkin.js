import { checkInTicket, listEvents } from '../api.js';
import { getToken, getUser, setupLogoutButton } from '../session.js';
import { el } from '../ui.js';

const status = document.querySelector('#checkin-status');
const tools = document.querySelector('#checkin-tools');
const eventSelect = document.querySelector('#event-id');
const form = document.querySelector('#checkin-form');
const codeInput = document.querySelector('#ticket-code');
const submitButton = form.querySelector('button[type="submit"]');
const scanButton = document.querySelector('#start-scan');
const video = document.querySelector('#camera');
let cameraStream;
let scanning = false;

setupLogoutButton();

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

async function startScanning() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera QR scanning is unavailable in this browser. Paste the ticket code instead.';
    return;
  }
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = cameraStream;
    video.hidden = false;
    await video.play();
    scanning = true;
    scanButton.textContent = 'Stop camera';
    status.textContent = 'Point the camera at the attendee’s ticket QR code.';
    const scan = async () => {
      if (!scanning) return;
      try {
        const codes = await detector.detect(video);
        if (codes[0]?.rawValue) {
          codeInput.value = codes[0].rawValue;
          stopScanning();
          status.textContent = 'Ticket code scanned. Submit it to check in.';
          codeInput.focus();
          return;
        }
      } catch { /* The next frame may decode successfully. */ }
      window.setTimeout(scan, 250);
    };
    void scan();
  } catch {
    status.textContent = 'Could not open the camera. Paste the ticket code instead.';
    stopScanning();
  }
}

function stopScanning() {
  scanning = false;
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = undefined;
  video.srcObject = null;
  video.hidden = true;
  scanButton.textContent = 'Scan with camera';
}

scanButton.addEventListener('click', () => {
  if (scanning) {
    stopScanning();
    status.textContent = 'Camera stopped. Paste a ticket code or start scanning again.';
  } else void startScanning();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  status.textContent = 'Checking ticket…';
  try {
    const result = await checkInTicket({ ticketCode: codeInput.value.trim(), eventId: eventSelect.value });
    status.textContent = `Admitted. Booking ${result.reference} checked in at ${formatDate(result.checkedInAt)}.`;
    form.reset();
  } catch (error) {
    status.textContent = error.code === 'DUPLICATE_SCAN'
      ? `Duplicate scan. This ticket was first used at ${formatDate(error.firstUsedAt)}.`
      : error.message || 'Could not check in this ticket.';
  } finally {
    submitButton.disabled = false;
  }
});

async function load() {
  if (!getToken()) {
    status.textContent = 'Log in with a staff account to check in tickets.';
    return;
  }
  if (getUser()?.role !== 'staff') {
    status.textContent = 'Staff role required. Sign in with an authorized staff account.';
    return;
  }
  status.textContent = 'Loading events…';
  try {
    const events = await listEvents();
    eventSelect.replaceChildren(
      el('option', { value: '', disabled: true, selected: true }, 'Choose event'),
      ...events.map((item) => el('option', { value: item.id }, `${item.title} — ${item.city}`)),
    );
    tools.hidden = false;
    status.textContent = events.length ? 'Choose the event, then paste or scan a ticket code.' : 'There are no published events to check in.';
  } catch (error) {
    status.textContent = error.message || 'Could not load events.';
  }
}

window.addEventListener('pagehide', stopScanning);
load();
