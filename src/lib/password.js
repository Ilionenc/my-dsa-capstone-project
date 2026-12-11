import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { DomainError } from '../domain/errors.js';

const scrypt = promisify(scryptCallback);
const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  if (typeof password !== 'string') {
    throw new DomainError('VALIDATION', 'password must be text');
  }

  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = await scrypt(password, salt, KEY_LENGTH);

  return [
    'scrypt',
    salt.toString('base64url'),
    Buffer.from(derivedKey).toString('base64url'),
  ].join('$');
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  const [algorithm, saltText, keyText, extra] = storedHash.split('$');

  if (algorithm !== 'scrypt' || !saltText || !keyText || extra !== undefined) {
    return false;
  }

  const salt = Buffer.from(saltText, 'base64url');
  const expectedKey = Buffer.from(keyText, 'base64url');

  if (
    salt.length !== SALT_LENGTH
    || expectedKey.length !== KEY_LENGTH
    || salt.toString('base64url') !== saltText
    || expectedKey.toString('base64url') !== keyText
  ) {
    return false;
  }

  const actualKey = Buffer.from(await scrypt(password, salt, KEY_LENGTH));
  return timingSafeEqual(actualKey, expectedKey);
}