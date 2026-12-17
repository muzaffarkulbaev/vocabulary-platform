import { AuditRepository } from '../../domain/repositories/AuditRepository.js';

export class InMemoryAuditRepository extends AuditRepository {
  #entries = [];

  constructor({ maxEntries = 1_000 } = {}) {
    super();
    this.maxEntries = maxEntries;
  }

  async append(entry) {
    this.#entries.unshift(entry);

    if (this.#entries.length > this.maxEntries) {
      this.#entries.length = this.maxEntries;
    }
  }

  async list(limit) {
    return this.#entries.slice(0, limit);
  }
}
