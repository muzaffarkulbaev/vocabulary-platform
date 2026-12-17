export class DomainRuleViolation extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'DomainRuleViolation';
    this.code = 'DOMAIN_RULE_VIOLATION';
    this.details = details;
  }
}
