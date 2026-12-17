import { DomainEventPublisher } from '../../application/ports/DomainEventPublisher.js';

export class EventBusDomainEventPublisher extends DomainEventPublisher {
  constructor({ events }) {
    super();
    this.events = events;
  }

  async publishAll(domainEvents) {
    for (const domainEvent of domainEvents) {
      await this.events.publishSafe(domainEvent.name, domainEvent.payload, {
        source: 'users',
        aggregateId: domainEvent.aggregateId,
        domainOccurredAt: domainEvent.occurredAt,
      });
    }
  }
}
