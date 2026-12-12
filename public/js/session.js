const TOKEN_KEY = 'event-ticketing-token';
const USER_KEY = 'event-ticketing-user';

export function saveSession(session) {
  if (
    !session
    || typeof session.token !== 'string'
    || !session.user
    || typeof session.user.id !== 'string'
  ) {
    throw new TypeError('A valid user session is required.');
  }

  // Store only the token and public user details, never a password or hash.
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  const savedUser = localStorage.getItem(USER_KEY);
  if (!savedUser) return null;

  try {
    return JSON.parse(savedUser);
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
export function setupLogoutButton() {
  const button = document.querySelector('#logout-button');
  if (!button) return;

  button.hidden = !getToken();
  button.addEventListener('click', () => {
    clearSession();
    window.location.assign('/login.html');
  });
}