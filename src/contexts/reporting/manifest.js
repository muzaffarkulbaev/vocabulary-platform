import { AUDIT_LOG_REQUIREMENT } from '../../contracts/auditLog.contract.js';
import { USERS_DIRECTORY_REQUIREMENT } from '../../contracts/usersDirectory.contract.js';

export default Object.freeze({
  name: 'reporting',
  version: '1.0.0',
  apiVersion: 1,
  dependencies: ['users', 'audit'],
  contracts: {
    provides: [],
    requires: [USERS_DIRECTORY_REQUIREMENT, AUDIT_LOG_REQUIREMENT],
  },
});
