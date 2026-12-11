import { DomainError } from '../domain/errors.js';
import { newId } from '../domain/ids.js';
import { requireText } from '../domain/validation.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/token.js';

const ALLOWED_ROLES = new Set(['attendee', 'organizer', 'staff']);
const INVALID_CREDENTIALS = 'Email or password is incorrect.';

function normalizeEmail(value) {
  const email = requireText(value, 'email').toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new DomainError('VALIDATION', 'email must be a valid email address');
  }

  return email;
}

function publicUser(user) {
  // Build the response explicitly. Never include passwordHash.
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email,
    role: user.role,
  };
}

function createSession(user) {
  return {
    user: publicUser(user),
    token: signToken({ sub: user.id, role: user.role }),
  };
}

export function createAuthService(repository) {
  if (!repository) {
    throw new TypeError('An auth repository is required.');
  }

  return {
    async signup(input = {}) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'signup details must be an object');
      }

      const email = normalizeEmail(input.email);

      if (typeof input.password !== 'string' || input.password.length < 8) {
        throw new DomainError(
          'VALIDATION',
          'password must be at least 8 characters',
        );
      }

      const role = input.role === undefined ? 'attendee' : input.role;

      if (typeof role !== 'string' || !ALLOWED_ROLES.has(role)) {
        throw new DomainError('VALIDATION', 'role is not allowed');
      }

      if (await repository.getUserByEmail(email)) {
        throw new DomainError('EMAIL_TAKEN', 'That email is already registered.');
      }

      const user = {
        id: newId(),
        name: input.name === undefined ? null : requireText(input.name, 'name'),
        email,
        passwordHash: await hashPassword(input.password),
        role,
      };

      await repository.saveUser(user);
      return createSession(user);
    },

    async login(input = {}) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'login details must be an object');
      }

      const email = normalizeEmail(input.email);

      if (typeof input.password !== 'string') {
        throw new DomainError('VALIDATION', 'password must be text');
      }

      const user = await repository.getUserByEmail(email);
      const passwordMatches = await verifyPassword(
        input.password,
        user?.passwordHash,
      );

      if (!user || !passwordMatches || !user.role) {
        throw new DomainError('INVALID_CREDENTIALS', INVALID_CREDENTIALS);
      }

      return createSession(user);
    },

    async getCurrentUser(userId) {
      const user = await repository.getUserById(
        requireText(userId, 'userId'),
      );

      if (!user || !user.role) {
        throw new DomainError('UNAUTHENTICATED', 'Authentication is required.');
      }

      return publicUser(user);
    },
  };
}