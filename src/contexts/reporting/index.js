import { Plugin } from '../../core/Plugin.js';
import { AUDIT_LOG_CONTRACT } from '../../contracts/auditLog.contract.js';
import { USERS_DIRECTORY_CONTRACT } from '../../contracts/usersDirectory.contract.js';
import { BuildSystemSummary } from './application/BuildSystemSummary.js';
import { createReportingRouter } from './interfaces/http/reportingRouter.js';

const REPORTING_APPLICATION = 'reporting.internal.build-system-summary';

export default class ReportingPlugin extends Plugin {
  async register({ container, contracts }) {
    container.registerFactory(REPORTING_APPLICATION, () => new BuildSystemSummary({
      usersDirectory: contracts.resolve(USERS_DIRECTORY_CONTRACT),
      auditLog: contracts.resolve(AUDIT_LOG_CONTRACT),
    }));
  }

  async boot({ container, mountRouter }) {
    const buildSystemSummary = container.resolve(REPORTING_APPLICATION);
    mountRouter('/api/reports', createReportingRouter({ buildSystemSummary }));
  }
}
