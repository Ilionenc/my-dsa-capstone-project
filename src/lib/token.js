import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto';
import { DomainError } from '../domain/errors.js';

const TOKEN_LIFETIME_SECONDS = 60 * 60;

function getSecret() {
  const secret = process.env.JWT_SECRET;

  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('Set the JWT_SECRET environment variable before using tokens.');
  }

  return secret;
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function unauthenticated() {
  return new DomainError('UNAUTHENTICATED', 'Token is invalid or expired.');
}

export function signToken(claims, { now = Date.now() } = {}) {
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) {
    throw new DomainError('VALIDATION', 'Token claims must be an object.');
  }

  if (!Number.isFinite(now)) {
    throw new DomainError('VALIDATION', 'Token time is invalid.');
  }

  const issuedAt = Math.floor(now / 1000);
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    ...claims,
    iat: issuedAt,
    exp: issuedAt + TOKEN_LIFETIME_SECONDS,
  });
  const unsignedToken = `${header}.${payload}`;

  const signature = createHmac('sha256', getSecret())
    .update(unsignedToken)
    .digest('base64url');

  return `${unsignedToken}.${signature}`;
}

export function verifyToken(token, { now = Date.now() } = {}) {
  const secret = getSecret();

  if (typeof token !== 'string' || !Number.isFinite(now)) {
    throw unauthenticated();
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some((part) => part === '')) {
      throw unauthenticated();
    }

    const [headerText, payloadText, signatureText] = parts;
    const header = JSON.parse(
      Buffer.from(headerText, 'base64url').toString('utf8'),
    );

    // Never accept a different algorithm, including "none".
    if (!header || header.alg !== 'HS256') {
      throw unauthenticated();
    }

    const expectedSignature = createHmac('sha256', secret)
      .update(`${headerText}.${payloadText}`)
      .digest();

    const actualSignature = Buffer.from(signatureText, 'base64url');

    if (
      actualSignature.length !== expectedSignature.length
      || actualSignature.toString('base64url') !== signatureText
      || !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      throw unauthenticated();
    }

    const payload = JSON.parse(
      Buffer.from(payloadText, 'base64url').toString('utf8'),
    );

    if (
      !payload
      || typeof payload !== 'object'
      || Array.isArray(payload)
      || !Number.isSafeInteger(payload.exp)
      || payload.exp <= Math.floor(now / 1000)
    ) {
      throw unauthenticated();
    }

    return payload;
  } catch {
    throw unauthenticated();
  }
}