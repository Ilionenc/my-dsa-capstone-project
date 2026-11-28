import { DomainError } from './errors.js';
import { requireDate } from './validation.js';
import { mergeSort } from './sorting.js';

export function summarizeEvent(event, tiers) {
  if (!Array.isArray(tiers)) throw new DomainError('VALIDATION', 'tiers must be an array');
  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tierCount: tiers.length,
    minPriceCents: tiers.length ? Math.min(...tiers.map((tier) => tier.priceCents)) : null,
    seatsLeft: tiers.reduce((total, tier) => total + tier.capacity - tier.sold, 0),
  };
}

function parseDate(value, field, endOfDay = false) {
  const timestamp = Date.parse(requireDate(value, field));
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return endOfDay && isDateOnly ? timestamp + 86400000 - 1 : timestamp;
}

function requireSummaries(summaries) {
  if (!Array.isArray(summaries)) throw new DomainError('VALIDATION', 'summaries must be an array');
  for (const event of summaries) {
    if (!event || typeof event !== 'object' || Array.isArray(event)
        || typeof event.id !== 'string' || typeof event.title !== 'string'
        || typeof event.city !== 'string' || typeof event.venue !== 'string'
        || typeof event.startsAt !== 'string') throw new DomainError('VALIDATION', 'invalid event summary');
    parseDate(event.startsAt, 'startsAt');
    if (event.minPriceCents !== null && event.minPriceCents !== undefined && (!Number.isSafeInteger(event.minPriceCents) || event.minPriceCents < 0)) throw new DomainError('VALIDATION', 'summary price must be whole cents');
    if (event.seatsLeft !== undefined && (!Number.isSafeInteger(event.seatsLeft) || event.seatsLeft < 0)) throw new DomainError('VALIDATION', 'summary seatsLeft must be a non-negative whole number');
  }
}

export function filterEvents(summaries, criteria = {}) {
  requireSummaries(summaries);
  if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria)) throw new DomainError('VALIDATION', 'criteria must be an object');
  const { q, city, from, to, maxPriceCents, onlyAvailable } = criteria;
  if (q !== undefined && typeof q !== 'string') throw new DomainError('VALIDATION', 'q must be text');
  if (city !== undefined && typeof city !== 'string') throw new DomainError('VALIDATION', 'city must be text');
  if (maxPriceCents !== undefined && (!Number.isSafeInteger(maxPriceCents) || maxPriceCents < 0)) {
    throw new DomainError('VALIDATION', 'maxPriceCents must be a non-negative whole number of cents');
  }
  if (onlyAvailable !== undefined && typeof onlyAvailable !== 'boolean') throw new DomainError('VALIDATION', 'onlyAvailable must be a boolean');
  const text = q === undefined ? '' : q.trim().toLowerCase();
  const wantedCity = city === undefined ? '' : city.trim().toLowerCase();
  const fromTime = from === undefined ? undefined : parseDate(from, 'from');
  const toTime = to === undefined ? undefined : parseDate(to, 'to', true);

  return summaries.filter((event) => {
    if (text && !(event.title + ' ' + event.venue).toLowerCase().includes(text)) return false;
    if (wantedCity && event.city.toLowerCase() !== wantedCity) return false;
    const startsAt = parseDate(event.startsAt, 'startsAt');
    if (fromTime !== undefined && startsAt < fromTime) return false;
    if (toTime !== undefined && startsAt > toTime) return false;
    if (maxPriceCents !== undefined && (event.minPriceCents === null || event.minPriceCents === undefined || event.minPriceCents > maxPriceCents)) return false;
    if (onlyAvailable && (!Number.isSafeInteger(event.seatsLeft) || event.seatsLeft <= 0)) return false;
    return true;
  });
}

function compareText(a, b) {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  return left < right ? -1 : left > right ? 1 : 0;
}

function byTitleThenId(a, b) {
  return compareText(a.title, b.title) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export const SORT_OPTIONS = Object.freeze(['date', 'price', 'availability']);

export function sortEvents(summaries, sortBy = 'date') {
  requireSummaries(summaries);
  if (!SORT_OPTIONS.includes(sortBy)) throw new DomainError('VALIDATION', 'unknown sort option');
  const compare = {
    date: (a, b) => a.startsAt.slice(0, 10).localeCompare(b.startsAt.slice(0, 10)) || byTitleThenId(a, b),
    price: (a, b) => {
      const pa = a.minPriceCents ?? Infinity;
      const pb = b.minPriceCents ?? Infinity;
      return (pa < pb ? -1 : pa > pb ? 1 : 0) || byTitleThenId(a, b);
    },
    availability: (a, b) => (b.seatsLeft - a.seatsLeft) || byTitleThenId(a, b),
  }[sortBy];
  return mergeSort(summaries, compare);
}

export function searchEvents(summaries, criteria = {}, sortBy = 'date') {
  return sortEvents(filterEvents(summaries, criteria), sortBy);
}

