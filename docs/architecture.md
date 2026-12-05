# Event Ticketing Architecture

## Layers

```mermaid
flowchart TD
    Browser --> Server
    Server --> Routes
    Routes --> Services
    Services --> DomainRules["Domain rules"]
    Services --> Repositories
    Repositories --> Database
```

- **Server:** Receives HTTP traffic and passes it to routes; it does not contain business rules.
- **Routes:** Translate requests and responses and call services; they do not implement business rules or database access.
- **Services:** Coordinate use cases by calling domain rules and repositories; they do not handle HTTP directly.
- **Domain rules:** Enforce business decisions; they do not handle HTTP or storage.
- **Repositories:** Read and write data; they do not decide business rules.
- **Database:** Stores data; it does not call application layers.


## Data model

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    EVENT ||--|{ TICKET_TIER : offers
    TICKET_TIER ||--o{ BOOKING : selected_for

    USER {
        string id
        string name
        string email
    }
    EVENT {
        string id
        string title
        string status
    }
    TICKET_TIER {
        string id
        string eventId
        string name
        int priceCents
        int capacity
        int seatsLeft
    }
    BOOKING {
        string id
        string reference
        string userId
        string tierId
        int quantity
        int amountCents
        string status
    }
```

## Booking life cycle

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid
    pending --> cancelled
    paid --> checked_in
    paid --> refunded
    paid --> cancelled
    cancelled --> [*]
    refunded --> [*]
    checked_in --> [*]
```
