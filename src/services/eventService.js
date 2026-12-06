import { DomainError } from '../domain/errors.js';
import { newId } from '../domain/ids.js';
import { searchEvents, summarizeEvent } from '../domain/eventSearch.js';
import {
  requireDate,
  requireText,
  requireWholeNumber,
} from '../domain/validation.js';

export function createEventService(repository) {
  if (!repository) {
    throw new TypeError('An event repository is required.');
  }

  return {
    async createEvent(input = {}) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'event must be an object');
      }

      const event = {
        id: newId(),
        organizerId: input.organizerId === undefined
          ? null
          : requireText(input.organizerId, 'organizerId'),
        title: requireText(input.title, 'title'),
        city: requireText(input.city, 'city'),
        venue: input.venue === undefined
          ? ''
          : requireText(input.venue, 'venue'),
        startsAt: requireDate(input.startsAt, 'startsAt'),
        status: 'draft',
      };

      return repository.saveEvent(event);
    },

    async addTier(eventId, input = {}) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');

      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'ticket tier must be an object');
      }

      const tier = {
        id: newId(),
        eventId: event.id,
        name: requireText(input.name, 'tier name'),
        priceCents: requireWholeNumber(input.priceCents, 'priceCents', 0),
        capacity: requireWholeNumber(input.capacity, 'capacity', 1),
        sold: 0,
      };

      return repository.saveTier(tier);
    },

    async publishEvent(eventId) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');

      const tiers = await repository.listTiersByEventId(event.id);
      if (tiers.length === 0) {
        throw new DomainError(
          'INVALID_STATE',
          'Add at least one ticket tier before publishing',
        );
      }

      event.status = 'published';
      return repository.saveEvent(event);
    },

    async unpublishEvent(eventId) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');

      event.status = 'draft';
      return repository.saveEvent(event);
    },

    async listEvents(criteria = {}, sortBy = 'date') {
      const events = await repository.listEvents();
      const publishedEvents = events.filter(
        (event) => event.status === 'published',
      );

      const summaries = await Promise.all(
        publishedEvents.map(async (event) => {
          const tiers = await repository.listTiersByEventId(event.id);
          return summarizeEvent(event, tiers);
        }),
      );

      return searchEvents(summaries, criteria, sortBy);
    },
  };
}