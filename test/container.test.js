import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Container } from '../src/core/Container.js';
import { DependencyResolutionError } from '../src/core/errors.js';

describe('Container', () => {
  it('возвращает один singleton-экземпляр', () => {
    const container = new Container();
    container.registerFactory('service', () => ({ id: Math.random() }));

    assert.strictEqual(container.resolve('service'), container.resolve('service'));
  });

  it('изолирует scoped-зависимости между scope', () => {
    const container = new Container();
    container.registerFactory('request-state', () => ({ id: Math.random() }), {
      lifetime: 'scoped',
    });

    const firstScope = container.createScope('first');
    const secondScope = container.createScope('second');

    assert.strictEqual(firstScope.resolve('request-state'), firstScope.resolve('request-state'));
    assert.notStrictEqual(firstScope.resolve('request-state'), secondScope.resolve('request-state'));
  });

  it('обнаруживает циклические зависимости', () => {
    const container = new Container();
    container.registerFactory('a', (resolver) => resolver.resolve('b'));
    container.registerFactory('b', (resolver) => resolver.resolve('a'));

    assert.throws(
      () => container.resolve('a'),
      (error) => error instanceof DependencyResolutionError
        && error.message.includes('a -> b -> a'),
    );
  });
});
