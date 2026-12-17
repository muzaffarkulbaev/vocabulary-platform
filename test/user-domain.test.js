import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { User } from '../src/contexts/users/domain/entities/User.js';
import { DomainRuleViolation } from '../src/contexts/users/domain/errors.js';

describe('User aggregate', () => {
  it('нормализует email и создаёт versioned domain event', () => {
    const user = User.create({
      id: 'user-1',
      name: ' Muzaffar ',
      email: 'USER@Example.com',
      now: '2026-08-04T00:00:00.000Z',
    });
    const events = user.pullDomainEvents();

    assert.equal(user.toPrimitives().name, 'Muzaffar');
    assert.equal(user.toPrimitives().email, 'user@example.com');
    assert.equal(events[0].name, 'users.created.v1');
    assert.equal(events[0].aggregateId, 'user-1');
  });

  it('защищает инвариант имени', () => {
    assert.throws(
      () => User.create({
        id: 'user-1',
        name: 'A',
        email: 'user@example.com',
        now: '2026-08-04T00:00:00.000Z',
      }),
      DomainRuleViolation,
    );
  });
});
