import { AuditEntry } from '../../domain/entities/AuditEntry.js';

export class RecordAuditEvent {
  constructor({ repository }) {
    this.repository = repository;
  }

  async execute(envelope) {
    await this.repository.append(AuditEntry.fromEventEnvelope(envelope));
  }
}
