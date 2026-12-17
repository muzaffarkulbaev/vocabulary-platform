import { USERS_DIRECTORY_CONTRACT } from '../../contracts/usersDirectory.contract.js';

export default Object.freeze({
  name: 'users',
  version: '1.0.0',
  apiVersion: 1,
  dependencies: [],
  contracts: {
    provides: [{
      name: USERS_DIRECTORY_CONTRACT.name,
      version: USERS_DIRECTORY_CONTRACT.version,
    }],
    requires: [],
  },
});
