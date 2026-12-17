import { randomUUID } from 'node:crypto';

function matches(pattern, eventName) {
  if (pattern === '*') {
    return true;
  }

  if (pattern.endsWith('*')) {
    return eventName.startsWith(pattern.slice(0, -1));
  }

  return pattern === eventName;
}

export class EventBus {
  #listeners = new Map();
  #logger;

  constructor({ logger } = {}) {
    this.#logger = logger;
  }

  on(pattern, handler, { priority = 0, once = false, owner = 'anonymous' } = {}) {
    if (typeof pattern !== 'string' || pattern.trim() === '') {
      throw new TypeError('Имя или шаблон события не может быть пустым');
    }

    if (typeof handler !== 'function') {
      throw new TypeError(`Обработчик события «${pattern}» должен быть функцией`);
    }

    const listener = {
      id: randomUUID(),
      pattern,
      handler,
      priority,
      once,
      owner,
    };

    const listeners = this.#listeners.get(pattern) ?? [];
    listeners.push(listener);
    listeners.sort((left, right) => right.priority - left.priority);
    this.#listeners.set(pattern, listeners);

    return () => this.off(listener.id);
  }

  once(pattern, handler, options = {}) {
    return this.on(pattern, handler, { ...options, once: true });
  }

  off(listenerId) {
    for (const [pattern, listeners] of this.#listeners) {
      const filtered = listeners.filter((listener) => listener.id !== listenerId);

      if (filtered.length === 0) {
        this.#listeners.delete(pattern);
      } else if (filtered.length !== listeners.length) {
        this.#listeners.set(pattern, filtered);
      }
    }
  }

  removeOwner(owner) {
    for (const [pattern, listeners] of this.#listeners) {
      const filtered = listeners.filter((listener) => listener.owner !== owner);

      if (filtered.length === 0) {
        this.#listeners.delete(pattern);
      } else {
        this.#listeners.set(pattern, filtered);
      }
    }
  }

  async publish(eventName, payload, metadata = {}) {
    if (typeof eventName !== 'string' || eventName.trim() === '') {
      throw new TypeError('Имя события не может быть пустым');
    }

    const envelope = Object.freeze({
      id: randomUUID(),
      name: eventName,
      occurredAt: new Date().toISOString(),
      payload,
      metadata: Object.freeze({ ...metadata }),
    });

    const listeners = [...this.#listeners.values()]
      .flat()
      .filter((listener) => matches(listener.pattern, eventName))
      .sort((left, right) => right.priority - left.priority);

    const errors = [];

    for (const listener of listeners) {
      try {
        await listener.handler(envelope);
      } catch (error) {
        errors.push(error);
      } finally {
        if (listener.once) {
          this.off(listener.id);
        }
      }
    }

    if (errors.length > 0) {
      throw new AggregateError(errors, `Ошибка при обработке события «${eventName}»`);
    }

    return envelope;
  }

  async publishSafe(eventName, payload, metadata = {}) {
    try {
      return await this.publish(eventName, payload, metadata);
    } catch (error) {
      this.#logger?.error('Не удалось доставить событие', { eventName, error });
      return null;
    }
  }

  listenerCount(pattern) {
    return this.#listeners.get(pattern)?.length ?? 0;
  }

  clear() {
    this.#listeners.clear();
  }
}
