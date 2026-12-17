import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Plugin } from './Plugin.js';
import { PluginLoadError } from './errors.js';

const PLUGIN_NAME_PATTERN = /^[a-z][a-z0-9-]*$/;

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function validateManifest(manifest, directoryName) {
  if (!manifest || typeof manifest !== 'object') {
    throw new PluginLoadError(`Плагин из каталога «${directoryName}» не экспортирует manifest`);
  }

  if (!PLUGIN_NAME_PATTERN.test(manifest.name ?? '')) {
    throw new PluginLoadError(`Некорректное имя плагина «${manifest.name ?? ''}»`, {
      directoryName,
      expectedPattern: PLUGIN_NAME_PATTERN.source,
    });
  }

  if (typeof manifest.version !== 'string' || manifest.version.trim() === '') {
    throw new PluginLoadError(`У плагина «${manifest.name}» не указана версия`);
  }

  if (manifest.apiVersion !== 1) {
    throw new PluginLoadError(`Плагин «${manifest.name}» использует неподдерживаемую версию API`, {
      expected: 1,
      actual: manifest.apiVersion,
    });
  }

  const dependencies = manifest.dependencies ?? [];

  if (!Array.isArray(dependencies) || dependencies.some((item) => typeof item !== 'string')) {
    throw new PluginLoadError(`Поле dependencies плагина «${manifest.name}» должно быть массивом строк`);
  }

  const contracts = manifest.contracts ?? { provides: [], requires: [] };
  const provides = contracts.provides ?? [];
  const requires = contracts.requires ?? [];

  for (const [field, references] of [['provides', provides], ['requires', requires]]) {
    if (!Array.isArray(references)) {
      throw new PluginLoadError(`Поле contracts.${field} плагина «${manifest.name}» должно быть массивом`);
    }

    for (const reference of references) {
      if (!reference || typeof reference.name !== 'string' || typeof reference.version !== 'string') {
        throw new PluginLoadError(
          `Плагин «${manifest.name}» содержит некорректную ссылку в contracts.${field}`,
        );
      }
    }
  }

  return Object.freeze({
    ...manifest,
    dependencies: Object.freeze([...new Set(dependencies)]),
    contracts: Object.freeze({
      provides: Object.freeze(provides.map((item) => Object.freeze({ ...item }))),
      requires: Object.freeze(requires.map((item) => Object.freeze({ ...item }))),
    }),
  });
}

function sortByDependencies(descriptors) {
  const byName = new Map(descriptors.map((descriptor) => [descriptor.manifest.name, descriptor]));
  const state = new Map();
  const ordered = [];
  const pathStack = [];

  const visit = (name) => {
    if (state.get(name) === 'visited') {
      return;
    }

    if (state.get(name) === 'visiting') {
      const cycleStart = pathStack.indexOf(name);
      const cycle = [...pathStack.slice(cycleStart), name];
      throw new PluginLoadError(`Обнаружен цикл зависимостей плагинов: ${cycle.join(' -> ')}`, { cycle });
    }

    const descriptor = byName.get(name);

    if (!descriptor) {
      throw new PluginLoadError(`Не найдена обязательная зависимость «${name}»`);
    }

    state.set(name, 'visiting');
    pathStack.push(name);

    for (const dependency of descriptor.manifest.dependencies) {
      if (!byName.has(dependency)) {
        throw new PluginLoadError(
          `Плагину «${name}» требуется отсутствующий или отключённый плагин «${dependency}»`,
          { plugin: name, dependency },
        );
      }

      visit(dependency);
    }

    pathStack.pop();
    state.set(name, 'visited');
    ordered.push(descriptor);
  };

  for (const descriptor of descriptors) {
    visit(descriptor.manifest.name);
  }

  return ordered;
}

export class PluginLoader {
  constructor({ directory, disabled = [], logger }) {
    this.directory = directory;
    this.disabled = new Set(disabled);
    this.logger = logger;
  }

  async load() {
    const entries = await readdir(this.directory, { withFileTypes: true });
    const pluginDirectories = entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .sort((left, right) => left.name.localeCompare(right.name));

    const descriptors = [];
    const seenNames = new Set();

    for (const entry of pluginDirectories) {
      const pluginDirectory = path.join(this.directory, entry.name);
      const manifestPath = path.join(pluginDirectory, 'manifest.js');
      const entryPath = path.join(pluginDirectory, 'index.js');

      if (!(await fileExists(manifestPath)) || !(await fileExists(entryPath))) {
        this.logger?.warn('Каталог пропущен: отсутствует manifest.js или index.js', {
          directory: pluginDirectory,
        });
        continue;
      }

      try {
        const [{ default: rawManifest }, { default: PluginClass }] = await Promise.all([
          import(pathToFileURL(manifestPath).href),
          import(pathToFileURL(entryPath).href),
        ]);
        const manifest = validateManifest(rawManifest, entry.name);

        if (this.disabled.has(manifest.name) || manifest.enabled === false) {
          this.logger?.info('Плагин отключён', { plugin: manifest.name });
          continue;
        }

        if (seenNames.has(manifest.name)) {
          throw new PluginLoadError(`Плагин «${manifest.name}» объявлен более одного раза`);
        }

        if (typeof PluginClass !== 'function') {
          throw new PluginLoadError(`Плагин «${manifest.name}» не имеет default-экспорта класса`);
        }

        const instance = new PluginClass(manifest);

        if (!(instance instanceof Plugin)) {
          throw new PluginLoadError(`Класс плагина «${manifest.name}» должен наследоваться от Plugin`);
        }

        seenNames.add(manifest.name);
        descriptors.push({ manifest, instance, directory: pluginDirectory });
      } catch (error) {
        if (error instanceof PluginLoadError) {
          throw error;
        }

        throw new PluginLoadError(`Не удалось загрузить плагин из «${entry.name}»`, {
          directory: pluginDirectory,
        }, error);
      }
    }

    return sortByDependencies(descriptors);
  }
}
