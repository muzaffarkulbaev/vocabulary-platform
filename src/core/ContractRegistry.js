import { ContractError } from './errors.js';

const SEMVER_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

function parseVersion(version, label = 'version') {
  const match = SEMVER_PATTERN.exec(version ?? '');

  if (!match) {
    throw new ContractError(`Некорректная семантическая версия контракта: «${version ?? ''}»`, {
      label,
      version,
    });
  }

  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }

  return 0;
}

export function satisfiesVersion(actualVersion, requirement) {
  const actual = parseVersion(actualVersion, 'actualVersion');

  if (requirement.startsWith('^')) {
    const minimum = parseVersion(requirement.slice(1), 'requirement');
    return actual[0] === minimum[0] && compareVersions(actual, minimum) >= 0;
  }

  return compareVersions(actual, parseVersion(requirement, 'requirement')) === 0;
}

function normalizeReference(reference) {
  if (!reference || typeof reference !== 'object') {
    throw new ContractError('Ссылка на контракт должна быть объектом');
  }

  if (typeof reference.name !== 'string' || reference.name.trim() === '') {
    throw new ContractError('У контракта отсутствует имя');
  }

  if (typeof reference.version !== 'string') {
    throw new ContractError(`У контракта «${reference.name}» отсутствует версия`);
  }

  if (reference.version.startsWith('^')) {
    parseVersion(reference.version.slice(1), 'version');
  } else {
    parseVersion(reference.version, 'version');
  }

  return { name: reference.name, version: reference.version };
}

function validateDefinition(definition) {
  const reference = normalizeReference(definition);

  if (reference.version.startsWith('^')) {
    throw new ContractError(`Определение контракта «${reference.name}» должно иметь точную версию`);
  }

  if (!Array.isArray(definition.methods) || definition.methods.length === 0) {
    throw new ContractError(`Контракт «${reference.name}» должен объявлять хотя бы один метод`);
  }

  if (definition.methods.some((method) => typeof method !== 'string' || method.trim() === '')) {
    throw new ContractError(`Контракт «${reference.name}» содержит некорректное описание метода`);
  }

  return Object.freeze({
    name: reference.name,
    version: reference.version,
    description: definition.description ?? '',
    methods: Object.freeze([...new Set(definition.methods)]),
  });
}

function manifestContracts(manifest) {
  return {
    provides: (manifest.contracts?.provides ?? []).map(normalizeReference),
    requires: (manifest.contracts?.requires ?? []).map(normalizeReference),
  };
}

export class ContractRegistry {
  #providers = new Map();
  #logger;

  constructor({ logger } = {}) {
    this.#logger = logger;
  }

  forPlugin(manifest) {
    const pluginName = manifest.name;
    const declarations = manifestContracts(manifest);

    return Object.freeze({
      provide: (definition, implementation) => this.#provide({
        pluginName,
        declarations,
        definition,
        implementation,
      }),
      resolve: (definitionOrReference) => this.#resolve({
        pluginName,
        declarations,
        definitionOrReference,
      }),
      has: (contractName) => this.#providers.has(contractName),
    });
  }

  validateProvider(manifest) {
    const declarations = manifestContracts(manifest);

    for (const declaration of declarations.provides) {
      const provider = this.#providers.get(declaration.name);

      if (!provider || provider.pluginName !== manifest.name) {
        throw new ContractError(
          `Плагин «${manifest.name}» не предоставил заявленный контракт «${declaration.name}»`,
          { plugin: manifest.name, contract: declaration },
        );
      }

      if (provider.definition.version !== declaration.version) {
        throw new ContractError(
          `Версия реализации «${declaration.name}» не совпадает с manifest`,
          {
            plugin: manifest.name,
            declared: declaration.version,
            implemented: provider.definition.version,
          },
        );
      }
    }
  }

  validateRequirements(manifests) {
    for (const manifest of manifests) {
      const { requires } = manifestContracts(manifest);

      for (const requirement of requires) {
        const provider = this.#providers.get(requirement.name);

        if (!provider) {
          throw new ContractError(
            `Плагину «${manifest.name}» требуется отсутствующий контракт «${requirement.name}»`,
            { consumer: manifest.name, contract: requirement },
          );
        }

        if (!satisfiesVersion(provider.definition.version, requirement.version)) {
          throw new ContractError(
            `Несовместимая версия контракта «${requirement.name}»`,
            {
              consumer: manifest.name,
              required: requirement.version,
              actual: provider.definition.version,
              provider: provider.pluginName,
            },
          );
        }
      }
    }
  }

  describe() {
    return [...this.#providers.values()].map((provider) => ({
      name: provider.definition.name,
      version: provider.definition.version,
      methods: [...provider.definition.methods],
      provider: provider.pluginName,
    }));
  }

  #provide({ pluginName, declarations, definition, implementation }) {
    const normalizedDefinition = validateDefinition(definition);
    const declaration = declarations.provides.find(
      (item) => item.name === normalizedDefinition.name,
    );

    if (!declaration) {
      throw new ContractError(
        `Плагин «${pluginName}» пытается предоставить необъявленный контракт «${normalizedDefinition.name}»`,
        { plugin: pluginName, contract: normalizedDefinition.name },
      );
    }

    if (declaration.version !== normalizedDefinition.version) {
      throw new ContractError(`Версия контракта «${normalizedDefinition.name}» не совпадает с manifest`, {
        plugin: pluginName,
        declared: declaration.version,
        implemented: normalizedDefinition.version,
      });
    }

    const existingProvider = this.#providers.get(normalizedDefinition.name);

    if (existingProvider) {
      throw new ContractError(`Контракт «${normalizedDefinition.name}» уже предоставлен`, {
        currentProvider: existingProvider.pluginName,
        attemptedProvider: pluginName,
      });
    }

    const missingMethods = normalizedDefinition.methods.filter(
      (method) => typeof implementation?.[method] !== 'function',
    );

    if (missingMethods.length > 0) {
      throw new ContractError(`Реализация контракта «${normalizedDefinition.name}» неполная`, {
        plugin: pluginName,
        missingMethods,
      });
    }

    this.#providers.set(normalizedDefinition.name, {
      pluginName,
      definition: normalizedDefinition,
      implementation,
    });
    this.#logger?.info('Контракт зарегистрирован', {
      contract: normalizedDefinition.name,
      version: normalizedDefinition.version,
      provider: pluginName,
    });

    return implementation;
  }

  #resolve({ pluginName, declarations, definitionOrReference }) {
    const requestedName = definitionOrReference?.name;
    const declaration = declarations.requires.find((item) => item.name === requestedName);

    if (!declaration) {
      throw new ContractError(
        `Плагин «${pluginName}» пытается использовать необъявленный контракт «${requestedName ?? ''}»`,
        { plugin: pluginName, contract: requestedName },
      );
    }

    const provider = this.#providers.get(requestedName);

    if (!provider) {
      throw new ContractError(`Контракт «${requestedName}» не имеет реализации`, {
        consumer: pluginName,
      });
    }

    if (!satisfiesVersion(provider.definition.version, declaration.version)) {
      throw new ContractError(`Версия контракта «${requestedName}» несовместима`, {
        consumer: pluginName,
        required: declaration.version,
        actual: provider.definition.version,
      });
    }

    return provider.implementation;
  }
}
