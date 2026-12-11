import { DomainError } from '../domain/errors.js';
import { verifyToken } from '../lib/token.js';

const ALLOWED_ROLES = new Set(['attendee', 'organizer', 'staff']);

export function requireUser(request) {
  const authorization = request?.headers?.authorization;

  if (typeof authorization !== 'string') {
    throw new DomainError('UNAUTHENTICATED', 'Authentication is required.');
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim());

  if (!match) {
    throw new DomainError('UNAUTHENTICATED', 'Authentication is required.');
  }

  const claims = verifyToken(match[1]);

  if (
    typeof claims.sub !== 'string'
    || claims.sub.trim() === ''
    || !ALLOWED_ROLES.has(claims.role)
  ) {
    throw new DomainError('UNAUTHENTICATED', 'Token is invalid or expired.');
  }

  return { id: claims.sub, role: claims.role };
}

export function requireRole(user, ...allowedRoles) {
  if (!user || typeof user.id !== 'string') {
    throw new DomainError('UNAUTHENTICATED', 'Authentication is required.');
  }

  if (!allowedRoles.includes(user.role)) {
    throw new DomainError('FORBIDDEN', 'You do not have permission to do that.');
  }

  return user;
}