export class AuditRepository {
  async append(_entry) {
    throw new Error('AuditRepository.append() must be implemented');
  }

  async list(_limit) {
    throw new Error('AuditRepository.list() must be implemented');
  }
}
