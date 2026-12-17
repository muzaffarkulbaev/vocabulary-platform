import { Plugin } from '../../core/Plugin.js';
import { AUDIT_LOG_CONTRACT } from '../../contracts/auditLog.contract.js';
import { AuditLogFacade } from './application/AuditLogFacade.js';
import { ListAuditEntries } from './application/use-cases/ListAuditEntries.js';
import { RecordAuditEvent } from './application/use-cases/RecordAuditEvent.js';
import { InMemoryAuditRepository } from './infrastructure/persistence/InMemoryAuditRepository.js';
import { createAuditRouter } from './interfaces/http/auditRouter.js';
import { AUDIT_TOKENS } from './tokens.js';

export default class AuditPlugin extends Plugin {
  #unsubscribe = null;

  async register({ container, config, contracts }) {
    container.registerFactory(AUDIT_TOKENS.repository, () => new InMemoryAuditRepository({
      maxEntries: config.maxEntries,
    }));
    container.registerFactory(AUDIT_TOKENS.application, (resolver) => {
      const repository = resolver.resolve(AUDIT_TOKENS.repository);
      return new AuditLogFacade({
        recordAuditEvent: new RecordAuditEvent({ repository }),
        listAuditEntries: new ListAuditEntries({ repository }),
      });
    });

    contracts.provide(AUDIT_LOG_CONTRACT, container.resolve(AUDIT_TOKENS.application));
  }

  async boot({ container, mountRouter }) {
    const auditLog = container.resolve(AUDIT_TOKENS.application);
    mountRouter('/api/audit', createAuditRouter({ auditLog }));
  }

  async start({ container, events }) {
    const auditLog = container.resolve(AUDIT_TOKENS.application);
    this.#unsubscribe = events.on(
      'users.*',
      (envelope) => auditLog.recordEvent(envelope),
      { owner: this.manifest.name },
    );
  }

  async stop() {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }
}
