import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EventBus } from '../src/core/EventBus.js';
import { HookManager } from '../src/core/HookManager.js';

describe('EventBus', () => {
  it('доставляет событие обработчику по wildcard-шаблону', async () => {
    const bus = new EventBus();
    const received = [];
    bus.on('users.*', (event) => received.push(event.name));

    await bus.publish('users.created', { id: '1' });

    assert.deepEqual(received, ['users.created']);
  });
});

describe('HookManager', () => {
  it('выполняет хуки с учётом приоритета и передаёт результат дальше', async () => {
    const hooks = new HookManager();
    hooks.tap('number', 'low', (value) => value * 2, { priority: 0 });
    hooks.tap('number', 'high', (value) => value + 3, { priority: 10 });

    assert.equal(await hooks.run('number', 2), 10);
  });
});
