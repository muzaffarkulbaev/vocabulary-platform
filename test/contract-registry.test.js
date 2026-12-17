import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ContractRegistry, satisfiesVersion } from '../src/core/ContractRegistry.js';
import { ContractError } from '../src/core/errors.js';

const contract = Object.freeze({
  name: 'example.reader',
  version: '1.2.0',
  methods: ['find', 'list'],
});

function manifest(name, { provides = [], requires = [] } = {}) {
  return { name, contracts: { provides, requires } };
}

describe('ContractRegistry', () => {
  it('проверяет совместимость SemVer', () => {
    assert.equal(satisfiesVersion('1.4.0', '^1.2.0'), true);
    assert.equal(satisfiesVersion('2.0.0', '^1.2.0'), false);
    assert.equal(satisfiesVersion('1.2.0', '1.2.0'), true);
  });

  it('регистрирует полную реализацию и отдаёт её объявленному потребителю', () => {
    const registry = new ContractRegistry();
    const providerManifest = manifest('provider', {
      provides: [{ name: contract.name, version: contract.version }],
    });
    const consumerManifest = manifest('consumer', {
      requires: [{ name: contract.name, version: '^1.0.0' }],
    });
    const implementation = { find() {}, list() {} };

    registry.forPlugin(providerManifest).provide(contract, implementation);
    registry.validateProvider(providerManifest);
    registry.validateRequirements([providerManifest, consumerManifest]);

    assert.strictEqual(registry.forPlugin(consumerManifest).resolve(contract), implementation);
  });

  it('отклоняет реализацию без обязательного метода', () => {
    const registry = new ContractRegistry();
    const providerManifest = manifest('provider', {
      provides: [{ name: contract.name, version: contract.version }],
    });

    assert.throws(
      () => registry.forPlugin(providerManifest).provide(contract, { find() {} }),
      (error) => error instanceof ContractError
        && error.details.missingMethods.includes('list'),
    );
  });

  it('отклоняет несовместимую major-версию', () => {
    const registry = new ContractRegistry();
    const providerManifest = manifest('provider', {
      provides: [{ name: contract.name, version: contract.version }],
    });
    const consumerManifest = manifest('consumer', {
      requires: [{ name: contract.name, version: '^2.0.0' }],
    });

    registry.forPlugin(providerManifest).provide(contract, { find() {}, list() {} });

    assert.throws(
      () => registry.validateRequirements([providerManifest, consumerManifest]),
      ContractError,
    );
  });
});
