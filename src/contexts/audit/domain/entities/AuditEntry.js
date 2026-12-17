export class AuditEntry {
  constructor({ id, eventName, occurredAt, payload, metadata }) {
    if (!id || !eventName || !occurredAt) {
      throw new TypeError('AuditEntry требует id, eventName и occurredAt');
    }

    this.id = id;
    this.eventName = eventName;
    this.occurredAt = occurredAt;
    this.payload = payload;
    this.metadata = metadata;
    Object.freeze(this);
  }

  static fromEventEnvelope(envelope) {
    return new AuditEntry({
      id: envelope.id,
      eventName: envelope.name,
      occurredAt: envelope.occurredAt,
      payload: envelope.payload,
      metadata: envelope.metadata,
    });
  }

  toPrimitives() {
    return {
      id: this.id,
      event: this.eventName,
      occurredAt: this.occurredAt,
      payload: this.payload,
      metadata: this.metadata,
    };
  }
}
