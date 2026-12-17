import { AUDIT_LOG_CONTRACT } from '../../contracts/auditLog.contract.js';

export default Object.freeze({
  name: 'audit',
  version: '1.0.0',
  apiVersion: 1,
  dependencies: ['users'],
  contracts: {
    provides: [{
      name: AUDIT_LOG_CONTRACT.name,
      version: AUDIT_LOG_CONTRACT.version,
    }],
    requires: [],
  },
});
