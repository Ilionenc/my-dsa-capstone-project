export const mockEvents = [
  {
    id: 'event-lagos-tech',
    title: 'Lagos Tech Meetup',
    city: 'Lagos',
    venue: 'Landmark Centre',
    startsAt: '2027-02-15T17:00:00.000Z',
    status: 'published',
    tiers: [
      {
        id: 'tier-tech-general',
        name: 'General',
        priceCents: 500000,
        capacity: 100,
        sold: 35,
        seatsLeft: 65,
      },
      {
        id: 'tier-tech-vip',
        name: 'VIP',
        priceCents: 1250000,
        capacity: 20,
        sold: 20,
        seatsLeft: 0,
      },
    ],
  },
  {
    id: 'event-abuja-music',
    title: 'Abuja Live Music Night',
    city: 'Abuja',
    venue: 'Unity Arena',
    startsAt: '2027-03-10T19:00:00.000Z',
    status: 'published',
    tiers: [
      {
        id: 'tier-music-standard',
        name: 'Standard',
        priceCents: 250000,
        capacity: 150,
        sold: 48,
        seatsLeft: 102,
      },
      {
        id: 'tier-music-front',
        name: 'Front Row',
        priceCents: 800000,
        capacity: 30,
        sold: 12,
        seatsLeft: 18,
      },
    ],
  },
];