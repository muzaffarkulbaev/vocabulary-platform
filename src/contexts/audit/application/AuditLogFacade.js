export class AuditLogFacade {
  constructor({ recordAuditEvent, listAuditEntries }) {
    this.recordAuditEvent = recordAuditEvent;
    this.listAuditEntries = listAuditEntries;
  }

  recordEvent(envelope) {
    return this.recordAuditEvent.execute(envelope);
  }

  listEntries(query) {
    return this.listAuditEntries.execute(query);
  }
}
