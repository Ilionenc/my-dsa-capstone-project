import { login, signup } from '../api.js';
import { saveSession, setupLogoutButton } from '../session.js';

setupLogoutButton();

const status = document.querySelector('#auth-status');
const loginForm = document.querySelector('#login-form');
const signupForm = document.querySelector('#signup-form');

function destinationFor(role) {
  if (role === 'organizer') return '/organizer.html';
  if (role === 'attendee') return '/tickets.html';
  return '/';
}

async function submitAuthForm(form, operation, loadingMessage) {
  const button = form.querySelector('button[type="submit"]');
  const details = Object.fromEntries(new FormData(form));

  button.disabled = true;
  status.textContent = loadingMessage;

  try {
    const session = await operation(details);
    saveSession(session);
    status.textContent = 'Success. Opening your account…';
    window.location.assign(destinationFor(session.user.role));
  } catch (error) {
    status.textContent = error.message || 'Could not complete the request. Please try again.';
    button.disabled = false;
  }
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAuthForm(loginForm, login, 'Logging in…');
});

signupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAuthForm(signupForm, signup, 'Creating your account…');
});