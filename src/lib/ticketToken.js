import { createHmac, timingSafeEqual } from 'node:crypto';
import { DomainError } from '../domain/errors.js';

function secretValue(secret) {
  const value = secret ?? process.env.TICKET_TOKEN_SECRET;
  if (typeof value !== 'string' || value.length < 32) {
    throw new Error('Set TICKET_TOKEN_SECRET to a value of at least 32 characters.');
  }
  if (value === process.env.JWT_SECRET) {
    throw new Error('TICKET_TOKEN_SECRET must be different from JWT_SECRET.');
  }
  return value;
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function invalid() {
  return new DomainError('INVALID', 'Ticket code is invalid.');
}

export function signTicketToken(reference, { now = Date.now(), secret } = {}) {
  if (typeof reference !== 'string' || !reference.trim() || !Number.isFinite(now)) {
    throw new TypeError('Ticket reference and valid issued-at time are required.');
  }
  const payload = encode({ reference, iat: Math.floor(now / 1000) });
  const signature = createHmac('sha256', secretValue(secret)).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyTicketToken(token, { secret } = {}) {
  const key = secretValue(secret);
  if (typeof token !== 'string' || token.length > 2048) throw invalid();
  try {
    const parts = token.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) throw invalid();
    const [payloadPart, signaturePart] = parts;
    const expected = createHmac('sha256', key).update(payloadPart).digest();
    const actual = Buffer.from(signaturePart, 'base64url');
    if (actual.length !== expected.length || actual.toString('base64url') !== signaturePart
      || !timingSafeEqual(actual, expected)) throw invalid();
    const json = Buffer.from(payloadPart, 'base64url').toString('utf8');
    const payload = JSON.parse(json);
    if (Buffer.from(json).toString('base64url') !== payloadPart
      || !payload || typeof payload !== 'object' || Array.isArray(payload)
      || Object.keys(payload).length !== 2
      || typeof payload.reference !== 'string' || !payload.reference.trim()
      || !Number.isSafeInteger(payload.iat) || payload.iat < 0) throw invalid();
    return { reference: payload.reference, iat: payload.iat };
  } catch {
    throw invalid();
  }
}
