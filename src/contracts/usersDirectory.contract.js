export const USERS_DIRECTORY_CONTRACT = Object.freeze({
  name: 'users.directory',
  version: '1.0.0',
  description: 'Публичный application-контракт bounded context Users',
  methods: Object.freeze([
    'listUsers',
    'getUserById',
    'createUser',
    'updateUser',
    'deleteUser',
  ]),
});

export const USERS_DIRECTORY_REQUIREMENT = Object.freeze({
  name: USERS_DIRECTORY_CONTRACT.name,
  version: '^1.0.0',
});
