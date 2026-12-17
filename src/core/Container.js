import { DependencyResolutionError } from './errors.js';

const VALID_LIFETIMES = new Set(['singleton', 'scoped', 'transient']);

function tokenToString(token) {
  return typeof token === 'symbol' ? token.description ?? token.toString() : String(token);
}

export class Container {
  #parent;
  #name;
  #registrations = new Map();
  #singletonCache = new Map();
  #scopedCache = new Map();
  #resolving = [];

  constructor({ parent = null, name = 'root' } = {}) {
    this.#parent = parent;
    this.#name = name;
  }

  registerValue(token, value, options = {}) {
    return this.#register(token, { kind: 'value', value, lifetime: 'singleton' }, options);
  }

  registerFactory(token, factory, { lifetime = 'singleton', override = false } = {}) {
    if (typeof factory !== 'function') {
      throw new TypeError(`Фабрика «${tokenToString(token)}» должна быть функцией`);
    }

    if (!VALID_LIFETIMES.has(lifetime)) {
      throw new TypeError(`Неизвестный жизненный цикл зависимости: ${lifetime}`);
    }

    return this.#register(token, { kind: 'factory', factory, lifetime }, { override });
  }

  registerClass(token, TargetClass, { dependencies = [], lifetime = 'singleton', override = false } = {}) {
    if (typeof TargetClass !== 'function') {
      throw new TypeError(`Зависимость «${tokenToString(token)}» должна быть классом`);
    }

    return this.registerFactory(
      token,
      (container) => new TargetClass(...dependencies.map((dependency) => container.resolve(dependency))),
      { lifetime, override },
    );
  }

  #register(token, registration, { override = false } = {}) {
    if (token === undefined || token === null || token === '') {
      throw new TypeError('Токен зависимости не может быть пустым');
    }

    if (this.#registrations.has(token) && !override) {
      throw new DependencyResolutionError(`Зависимость «${tokenToString(token)}» уже зарегистрирована`, {
        token: tokenToString(token),
        container: this.#name,
      });
    }

    this.#registrations.set(token, registration);
    this.#singletonCache.delete(token);
    this.#scopedCache.delete(token);
    return this;
  }

  has(token) {
    return this.#findRegistration(token) !== null;
  }

  resolve(token) {
    const match = this.#findRegistration(token);

    if (!match) {
      throw new DependencyResolutionError(`Зависимость «${tokenToString(token)}» не зарегистрирована`, {
        token: tokenToString(token),
        container: this.#name,
      });
    }

    const { owner, registration } = match;

    if (registration.kind === 'value') {
      return registration.value;
    }

    const resolutionContainer = registration.lifetime === 'singleton' ? owner : this;
    const cache = registration.lifetime === 'singleton'
      ? owner.#singletonCache
      : registration.lifetime === 'scoped'
        ? this.#scopedCache
        : null;

    if (cache?.has(token)) {
      return cache.get(token);
    }

    if (resolutionContainer.#resolving.includes(token)) {
      const chain = [...resolutionContainer.#resolving, token].map(tokenToString);
      throw new DependencyResolutionError(`Обнаружена циклическая зависимость: ${chain.join(' -> ')}`, { chain });
    }

    resolutionContainer.#resolving.push(token);

    try {
      const instance = registration.factory(resolutionContainer);
      cache?.set(token, instance);
      return instance;
    } finally {
      resolutionContainer.#resolving.pop();
    }
  }

  createScope(name = `scope-${Date.now()}`) {
    return new Container({ parent: this, name });
  }

  listTokens() {
    const tokens = new Set(this.#parent?.listTokens() ?? []);

    for (const token of this.#registrations.keys()) {
      tokens.add(token);
    }

    return [...tokens];
  }

  #findRegistration(token) {
    if (this.#registrations.has(token)) {
      return { owner: this, registration: this.#registrations.get(token) };
    }

    return this.#parent?.#findRegistration(token) ?? null;
  }
}
