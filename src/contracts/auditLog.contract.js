export const AUDIT_LOG_CONTRACT = Object.freeze({
  name: 'audit.log',
  version: '1.0.0',
  description: 'Контракт чтения журнала аудита',
  methods: Object.freeze(['listEntries']),
});

export const AUDIT_LOG_REQUIREMENT = Object.freeze({
  name: AUDIT_LOG_CONTRACT.name,
  version: '^1.0.0',
});
