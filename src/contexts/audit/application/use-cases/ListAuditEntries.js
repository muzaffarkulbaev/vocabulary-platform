export class ListAuditEntries {
  constructor({ repository }) {
    this.repository = repository;
  }

  async execute({ limit = 50 } = {}) {
    const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 50, 1), 100);
    const entries = await this.repository.list(safeLimit);
    return entries.map((entry) => entry.toPrimitives());
  }
}
