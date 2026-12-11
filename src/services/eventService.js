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

function requireEventOwner(event, organizerId) {
  const userId = requireText(organizerId, 'organizerId');

  if (event.organizerId !== userId) {
    throw new DomainError('FORBIDDEN', 'You do not own this event.');
  }
}



  return {
    async createEvent(input = {}, organizerId) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'event must be an object');
      }

      const event = {
        id: newId(),
        organizerId: requireText(organizerId, 'organizerId'),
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

    async addTier(eventId, organizerId, input = {}) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
        requireEventOwner(event, organizerId);

      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'ticket tier must be an object');
      }
      
      const tierName = requireText(input.name, 'tier name');
const existingTiers = await repository.listTiersByEventId(event.id);

if (existingTiers.some((tier) => tier.name === tierName)) {
  throw new DomainError(
    'INVALID_STATE',
    'A ticket tier with this name already exists for this event',
  );
}

      const tier = {
        id: newId(),
        eventId: event.id,
        name: tierName,
        priceCents: requireWholeNumber(input.priceCents, 'priceCents', 0),
        capacity: requireWholeNumber(input.capacity, 'capacity', 1),
        sold: 0,
      };

      return repository.saveTier(tier);
    },

    async publishEvent(eventId, organizerId) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
      requireEventOwner(event, organizerId);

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

    async unpublishEvent(eventId, organizerId) {
      const event = await repository.getEventById(
        requireText(eventId, 'eventId'),
      );
      if (!event) throw new DomainError('NOT_FOUND', 'Event not found');
      requireEventOwner(event, organizerId);

      event.status = 'draft';
      return repository.saveEvent(event);
    },

    async getEvent(eventId) {
  const event = await repository.getEventById(
    requireText(eventId, 'eventId'),
  );

  if (!event || event.status !== 'published') {
    throw new DomainError('NOT_FOUND', 'Event not found');
  }

  const tiers = await repository.listTiersByEventId(event.id);

  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tiers: tiers.map((tier) => ({
      id: tier.id,
      name: tier.name,
      priceCents: tier.priceCents,
      capacity: tier.capacity,
      sold: tier.sold,
      seatsLeft: tier.capacity - tier.sold,
    })),
  };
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