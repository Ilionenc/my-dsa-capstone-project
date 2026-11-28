// Input rules shared by the Build 1 in-memory store and the Build 4 services.
// Pure functions: they return a clean value or throw a DomainError.

import { DomainError } from './errors.js';

export const MAX_TICKETS_PER_BOOKING = 10;

export function requireText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DomainError('VALIDATION', `${field} is required`);
  }
  return value.trim();
}

export function requireWholeNumber(value, field, min) {
  if (!Number.isSafeInteger(value) || value < min) {
    throw new DomainError('VALIDATION', `${field} must be a whole number of at least ${min}`);
  }
  return value;
}

export function requireDate(value, field) {
  if (typeof value !== 'string') throw new DomainError('VALIDATION', `${field} must be an ISO date string`);
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2}))?$/.exec(value);
  if (!match) throw new DomainError('VALIDATION', `${field} must be an ISO date string`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] === undefined ? 0 : Number(match[4]);
  const minute = match[5] === undefined ? 0 : Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const zone = match[7];
  const daysInMonth = month >= 1 && month <= 12 ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0;
  const validZone = !zone || zone === 'Z' || (Number(zone.slice(1, 3)) <= 23 && Number(zone.slice(4, 6)) <= 59);
  const date = new Date(value);
  if (day < 1 || day > daysInMonth || hour > 23 || minute > 59 || second > 59 || !validZone || Number.isNaN(date.getTime())) {
    throw new DomainError('VALIDATION', `${field} must be a real ISO date`);
  }
  return date.toISOString();
}

export function requireQuantity(quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING) {
    throw new DomainError('VALIDATION', `quantity must be between 1 and ${MAX_TICKETS_PER_BOOKING}`);
  }
  return quantity;
}

export function seatsLeft(tier) {
  return tier.capacity - tier.sold;
}

// The SOLD_OUT error, with a message that says how many seats are left.
export function soldOutError(tier) {
  const left = seatsLeft(tier);
  const message = left <= 0 ? `${tier.name} is sold out` : `Only ${left} ticket(s) left in ${tier.name}`;
  return new DomainError('SOLD_OUT', message, { seatsLeft: Math.max(left, 0) });
}

export function assertSeatsAvailable(tier, quantity) {
  if (seatsLeft(tier) < quantity) throw soldOutError(tier);
}


