export class DomainEventPublisher {
  async publishAll(_domainEvents) {
    throw new Error('DomainEventPublisher.publishAll() must be implemented');
  }
}
