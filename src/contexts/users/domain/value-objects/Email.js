import { DomainRuleViolation } from '../errors.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  #value;

  constructor(value) {
    const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';

    if (!EMAIL_PATTERN.test(normalized)) {
      throw new DomainRuleViolation('Email имеет некорректный формат', { field: 'email' });
    }

    this.#value = normalized;
    Object.freeze(this);
  }

  toString() {
    return this.#value;
  }

  equals(other) {
    return other instanceof Email && other.#value === this.#value;
  }
}
