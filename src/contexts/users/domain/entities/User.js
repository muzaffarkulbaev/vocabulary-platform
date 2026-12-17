import { Email } from '../value-objects/Email.js';
import { DomainRuleViolation } from '../errors.js';

function normalizeName(name) {
  const normalized = typeof name === 'string' ? name.trim() : '';

  if (normalized.length < 2 || normalized.length > 100) {
    throw new DomainRuleViolation('Имя должно содержать от 2 до 100 символов', { field: 'name' });
  }

  return normalized;
}

export class User {
  #id;
  #name;
  #email;
  #createdAt;
  #updatedAt;
  #domainEvents = [];

  constructor({ id, name, email, createdAt, updatedAt }) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new DomainRuleViolation('Идентификатор пользователя обязателен', { field: 'id' });
    }

    this.#id = id;
    this.#name = normalizeName(name);
    this.#email = email instanceof Email ? email : new Email(email);
    this.#createdAt = createdAt;
    this.#updatedAt = updatedAt;
  }

  static create({ id, name, email, now }) {
    const user = new User({ id, name, email, createdAt: now, updatedAt: now });
    user.#record('users.created.v1', user.toPrimitives(), now);
    return user;
  }

  static rehydrate(snapshot) {
    return new User(snapshot);
  }

  rename(name, now) {
    const normalized = normalizeName(name);

    if (normalized === this.#name) {
      return;
    }

    this.#name = normalized;
    this.#updatedAt = now;
    this.#record('users.updated.v1', this.toPrimitives(), now);
  }

  changeEmail(email, now) {
    const nextEmail = email instanceof Email ? email : new Email(email);

    if (nextEmail.equals(this.#email)) {
      return;
    }

    this.#email = nextEmail;
    this.#updatedAt = now;
    this.#record('users.updated.v1', this.toPrimitives(), now);
  }

  markDeleted(now) {
    this.#record('users.deleted.v1', this.toPrimitives(), now);
  }

  pullDomainEvents() {
    const events = [...this.#domainEvents];
    this.#domainEvents.length = 0;
    return events;
  }

  toPrimitives() {
    return {
      id: this.#id,
      name: this.#name,
      email: this.#email.toString(),
      createdAt: this.#createdAt,
      updatedAt: this.#updatedAt,
    };
  }

  #record(name, payload, occurredAt) {
    this.#domainEvents.push(Object.freeze({
      name,
      aggregateId: this.#id,
      occurredAt,
      payload: Object.freeze({ ...payload }),
    }));
  }
}
