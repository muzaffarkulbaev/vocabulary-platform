export class HookManager {
  #hooks = new Map();

  tap(hookName, owner, handler, { priority = 0 } = {}) {
    if (typeof hookName !== 'string' || hookName.trim() === '') {
      throw new TypeError('Имя хука не может быть пустым');
    }

    if (typeof handler !== 'function') {
      throw new TypeError(`Обработчик хука «${hookName}» должен быть функцией`);
    }

    const tap = { owner, handler, priority };
    const taps = this.#hooks.get(hookName) ?? [];
    taps.push(tap);
    taps.sort((left, right) => right.priority - left.priority);
    this.#hooks.set(hookName, taps);

    return () => {
      const current = this.#hooks.get(hookName) ?? [];
      const filtered = current.filter((item) => item !== tap);

      if (filtered.length === 0) {
        this.#hooks.delete(hookName);
      } else {
        this.#hooks.set(hookName, filtered);
      }
    };
  }

  async run(hookName, initialValue) {
    let value = initialValue;

    for (const tap of this.#hooks.get(hookName) ?? []) {
      const nextValue = await tap.handler(value);

      if (nextValue !== undefined) {
        value = nextValue;
      }
    }

    return value;
  }

  removeOwner(owner) {
    for (const [hookName, taps] of this.#hooks) {
      const filtered = taps.filter((tap) => tap.owner !== owner);

      if (filtered.length === 0) {
        this.#hooks.delete(hookName);
      } else {
        this.#hooks.set(hookName, filtered);
      }
    }
  }

  clear() {
    this.#hooks.clear();
  }
}
