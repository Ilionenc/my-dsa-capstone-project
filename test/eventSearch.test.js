import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore,
  createEvent,
  addTier,
  publishEvent,
  bookTickets,
  listEventSummaries,
} from '../src/domain/inventory.js';
import { filterEvents, sortEvents, searchEvents } from '../src/domain/eventSearch.js';
import { DomainError } from '../src/domain/errors.js';

const titles = (events) => events.map((e) => e.title);

describe('event search', () => {
  let summaries;

  before(() => {
    const store = createStore();
    const make = (title, city, startsAt, tiers, { publish = true } = {}) => {
      const event = createEvent(store, { title, city, venue: `${city} Hall`, startsAt, organizerId: 'org' });
      const created = tiers.map((t) => addTier(store, event.id, t));
      if (publish) publishEvent(store, event.id);
      return { event, created };
    };

    make('Jazz Night', 'Lagos', '2026-12-10T19:00:00Z', [{ name: 'GA', priceCents: 3000, capacity: 50 }]);
    make('Tech Summit', 'Abuja', '2026-12-05T09:00:00Z', [
      { name: 'GA', priceCents: 10000, capacity: 100 },
      { name: 'VIP', priceCents: 25000, capacity: 10 },
    ]);
    make('Food Fair', 'Lagos', '2026-12-05T12:00:00Z', [{ name: 'Entry', priceCents: 0, capacity: 500 }]);
    const sold = make('Sold Out Gig', 'Ibadan', '2026-12-20T20:00:00Z', [
      { name: 'GA', priceCents: 5000, capacity: 2 },
    ]);
    bookTickets(store, sold.created[0].id, 'u1', 2);
    make('Secret Draft', 'Lagos', '2026-12-01T10:00:00Z', [{ name: 'GA', priceCents: 100, capacity: 5 }], {
      publish: false,
    });

    summaries = listEventSummaries(store);
  });

  it('hides drafts from the public list', () => {
    assert.equal(summaries.length, 4);
    assert.ok(!titles(summaries).includes('Secret Draft'));
  });

  it('summarises price and seats across tiers', () => {
    const summit = summaries.find((e) => e.title === 'Tech Summit');
    assert.equal(summit.minPriceCents, 10000);
    assert.equal(summit.seatsLeft, 110);
  });

  describe('filtering', () => {
    it('by city, ignoring case', () => {
      assert.deepEqual(titles(filterEvents(summaries, { city: 'lagos' })).sort(), ['Food Fair', 'Jazz Night']);
    });

    it('by text in the title or venue', () => {
      assert.deepEqual(titles(filterEvents(summaries, { q: 'summit' })), ['Tech Summit']);
      assert.deepEqual(titles(filterEvents(summaries, { q: 'ibadan hall' })), ['Sold Out Gig']);
    });

    it('by maximum price, including free events', () => {
      assert.deepEqual(titles(filterEvents(summaries, { maxPriceCents: 3000 })).sort(), ['Food Fair', 'Jazz Night']);
      assert.deepEqual(titles(filterEvents(summaries, { maxPriceCents: 0 })), ['Food Fair']);
    });

    it('by date range, where a date-only "to" includes the whole day', () => {
      const result = filterEvents(summaries, { from: '2026-12-05', to: '2026-12-05' });
      assert.deepEqual(titles(result).sort(), ['Food Fair', 'Tech Summit']);
    });

    it('can hide sold-out events', () => {
      assert.ok(!titles(filterEvents(summaries, { onlyAvailable: true })).includes('Sold Out Gig'));
    });

    it('rejects nonsense input', () => {
      assert.throws(() => filterEvents(summaries, { from: 'yesterday-ish' }), DomainError);
      assert.throws(() => filterEvents(summaries, { maxPriceCents: -5 }), DomainError);
    });
  });

  describe('sorting', () => {
    it('by date (default), earliest first', () => {
      assert.deepEqual(titles(sortEvents(summaries)), ['Food Fair', 'Tech Summit', 'Jazz Night', 'Sold Out Gig']);
    });

    it('by price, cheapest first', () => {
      assert.deepEqual(titles(sortEvents(summaries, 'price')), ['Food Fair', 'Jazz Night', 'Sold Out Gig', 'Tech Summit']);
    });

    it('by availability, most seats first', () => {
      assert.deepEqual(titles(sortEvents(summaries, 'availability')), [
        'Food Fair',
        'Tech Summit',
        'Jazz Night',
        'Sold Out Gig',
      ]);
    });

    it('does not change the input and rejects unknown sort keys', () => {
      const before = titles(summaries);
      sortEvents(summaries, 'price');
      assert.deepEqual(titles(summaries), before);
      assert.throws(() => sortEvents(summaries, 'constructor'), DomainError);
    });
  });

  it('searchEvents filters then sorts', () => {
    const result = searchEvents(summaries, { city: 'Lagos' }, 'price');
    assert.deepEqual(titles(result), ['Food Fair', 'Jazz Night']);
  });
});


describe('Build 2 search edge cases', () => {
  it('excludes events with no tiers from a maximum-price filter', () => {
    const noTiers = { id: 'none', title: 'No tickets', city: 'Lagos', venue: '', startsAt: '2026-12-05T17:00:00.000Z', tierCount: 0, minPriceCents: null, seatsLeft: 0 };
    assert.deepEqual(filterEvents([noTiers], { maxPriceCents: 100 }), []);
  });

  it('supports empty lists and leaves a filtered input unchanged', () => {
    assert.deepEqual(searchEvents([], {}, 'date'), []);
    const events = [
      { id: '1', title: 'A', city: 'Lagos', venue: '', startsAt: '2026-12-05T17:00:00.000Z', minPriceCents: 10, seatsLeft: 1 },
      { id: '2', title: 'B', city: 'Abuja', venue: '', startsAt: '2026-12-06T17:00:00.000Z', minPriceCents: 20, seatsLeft: 2 },
    ];
    const original = structuredClone(events);
    const filtered = filterEvents(events, { city: 'lagos' });
    assert.equal(filtered.length, 1);
    assert.deepEqual(events, original);
  });

  it('rejects fractional cents and malformed criteria with VALIDATION', () => {
    assert.throws(() => filterEvents([], { maxPriceCents: 12.5 }), (error) => error instanceof DomainError && error.code === 'VALIDATION');
    assert.throws(() => filterEvents([], null), (error) => error instanceof DomainError && error.code === 'VALIDATION');
  });
});

describe('Build 2 acceptance checks', () => {
  it('returns a new filtered array and never mutates its source array', () => {
    const input = [
      { id: 'lagos', title: 'Lagos Night', city: 'Lagos', venue: '', startsAt: '2026-12-05T17:00:00.000Z', minPriceCents: 100, seatsLeft: 5 },
      { id: 'abuja', title: 'Abuja Night', city: 'Abuja', venue: '', startsAt: '2026-12-05T17:00:00.000Z', minPriceCents: 100, seatsLeft: 5 },
    ];
    const original = structuredClone(input);
    const filtered = filterEvents(input, { city: 'lagos' });
    assert.notEqual(filtered, input);
    assert.equal(filtered.length, 1);
    assert.deepEqual(input, original);
  });

  it('sorts same-day events by title even when their times differ', () => {
    const input = [
      { id: 'z', title: 'Zulu', city: 'Lagos', venue: '', startsAt: '2026-12-05T09:00:00.000Z', minPriceCents: 100, seatsLeft: 5 },
      { id: 'a', title: 'Alpha', city: 'Lagos', venue: '', startsAt: '2026-12-05T20:00:00.000Z', minPriceCents: 100, seatsLeft: 5 },
    ];
    assert.deepEqual(titles(sortEvents(input, 'date')), ['Alpha', 'Zulu']);
  });
});
