import http from 'node:http';
import { Container } from './Container.js';
import { ContractRegistry } from './ContractRegistry.js';
import { EventBus } from './EventBus.js';
import { HookManager } from './HookManager.js';
import { PluginLoader } from './PluginLoader.js';
import { KernelError } from './errors.js';
import { CORE_TOKENS } from './tokens.js';
import { createHttpApp, finalizeHttpApp } from '../http/createHttpApp.js';

export const KernelState = Object.freeze({
  created: 'created',
  initializing: 'initializing',
  ready: 'ready',
  starting: 'starting',
  running: 'running',
  stopping: 'stopping',
  stopped: 'stopped',
  failed: 'failed',
});

function publicPluginInfo(descriptor) {
  return {
    name: descriptor.manifest.name,
    version: descriptor.manifest.version,
    dependencies: [...descriptor.manifest.dependencies],
    contracts: {
      provides: descriptor.manifest.contracts.provides.map((item) => ({ ...item })),
      requires: descriptor.manifest.contracts.requires.map((item) => ({ ...item })),
    },
    status: descriptor.status,
  };
}

export class Kernel {
  constructor({ config, logger, pluginLoader } = {}) {
    if (!config || !logger) {
      throw new TypeError('Kernel требует config и logger');
    }

    this.config = config;
    this.logger = logger.child({ component: 'kernel' });
    this.state = KernelState.created;
    this.startedAt = null;
    this.server = null;
    this.plugins = [];
    this.routeMounts = [];
    this.httpFinalized = false;

    this.container = new Container();
    this.events = new EventBus({ logger: this.logger.child({ component: 'events' }) });
    this.hooks = new HookManager();
    this.contracts = new ContractRegistry({
      logger: this.logger.child({ component: 'contracts' }),
    });
    this.app = createHttpApp({
      container: this.container,
      config: this.config,
      logger: logger.child({ component: 'http' }),
    });

    const runtimeApi = Object.freeze({
      getState: () => this.state,
      getPlugins: () => this.plugins.map(publicPluginInfo),
      getContracts: () => this.contracts.describe(),
      getUptimeSeconds: () => this.startedAt
        ? Math.floor((Date.now() - this.startedAt.getTime()) / 1_000)
        : 0,
    });

    this.container.registerValue(CORE_TOKENS.config, this.config);
    this.container.registerValue(CORE_TOKENS.logger, logger);
    this.container.registerValue(CORE_TOKENS.events, this.events);
    this.container.registerValue(CORE_TOKENS.hooks, this.hooks);
    this.container.registerValue(CORE_TOKENS.contracts, this.contracts);
    this.container.registerValue(CORE_TOKENS.runtime, runtimeApi);
    this.container.registerValue(CORE_TOKENS.httpApp, this.app);

    this.pluginLoader = pluginLoader ?? new PluginLoader({
      directory: this.config.plugins.directory,
      disabled: this.config.plugins.disabled,
      logger: this.logger.child({ component: 'plugin-loader' }),
    });
  }

  async initialize() {
    if (this.state === KernelState.ready || this.state === KernelState.running) {
      return this;
    }

    if (this.state !== KernelState.created) {
      throw new KernelError(`Нельзя инициализировать ядро из состояния «${this.state}»`, {
        code: 'INVALID_KERNEL_STATE',
      });
    }

    this.state = KernelState.initializing;

    try {
      const loadedPlugins = await this.pluginLoader.load();
      this.plugins = loadedPlugins.map((descriptor) => ({ ...descriptor, status: 'loaded' }));

      for (const descriptor of this.plugins) {
        descriptor.context = this.#createPluginContext(descriptor);
        await descriptor.instance.register(descriptor.context);
        this.contracts.validateProvider(descriptor.manifest);
        descriptor.status = 'registered';
        this.logger.info('Плагин зарегистрирован', { plugin: descriptor.manifest.name });
      }

      this.contracts.validateRequirements(this.plugins.map((descriptor) => descriptor.manifest));

      await this.hooks.run('kernel:after-register', {
        plugins: this.plugins.map(publicPluginInfo),
      });

      for (const descriptor of this.plugins) {
        await descriptor.instance.boot(descriptor.context);
        descriptor.status = 'booted';
        this.logger.info('Плагин инициализирован', { plugin: descriptor.manifest.name });
      }

      await this.hooks.run('http:before-routes', { app: this.app });

      for (const mount of this.routeMounts) {
        this.app.use(mount.basePath, mount.router);
        this.logger.info('Маршрутизатор подключён', {
          plugin: mount.plugin,
          basePath: mount.basePath,
        });
      }

      await this.hooks.run('http:after-routes', { app: this.app });
      finalizeHttpApp(this.app, {
        config: this.config,
        logger: this.logger.child({ component: 'http-errors' }),
      });
      this.httpFinalized = true;
      this.state = KernelState.ready;

      await this.hooks.run('kernel:ready', {
        plugins: this.plugins.map(publicPluginInfo),
      });

      return this;
    } catch (error) {
      this.logger.error('Инициализация ядра завершилась ошибкой', { error });
      await this.#rollbackPlugins();
      this.state = KernelState.failed;
      throw error;
    }
  }

  async start() {
    if (this.state === KernelState.created) {
      await this.initialize();
    }

    if (this.state !== KernelState.ready) {
      throw new KernelError(`Нельзя запустить ядро из состояния «${this.state}»`, {
        code: 'INVALID_KERNEL_STATE',
      });
    }

    this.state = KernelState.starting;

    try {
      for (const descriptor of this.plugins) {
        await descriptor.instance.start(descriptor.context);
        descriptor.status = 'started';
      }

      this.server = http.createServer(this.app);
      await new Promise((resolve, reject) => {
        this.server.once('error', reject);
        this.server.listen(this.config.http.port, this.config.http.host, () => {
          this.server.off('error', reject);
          resolve();
        });
      });

      this.startedAt = new Date();
      this.state = KernelState.running;
      const address = this.address();

      await this.events.publishSafe('kernel.started', address, { source: 'kernel' });
      this.logger.info('Приложение запущено', address);
      return address;
    } catch (error) {
      this.logger.error('Запуск ядра завершился ошибкой', { error });
      await this.#rollbackPlugins();
      this.state = KernelState.failed;
      throw error;
    }
  }

  address() {
    const address = this.server?.address();

    if (!address || typeof address === 'string') {
      return null;
    }

    const hostForUrl = address.address.includes(':') ? `[${address.address}]` : address.address;

    return {
      host: address.address,
      port: address.port,
      url: `http://${hostForUrl}:${address.port}`,
    };
  }

  async stop() {
    if (this.state === KernelState.stopped) {
      return;
    }

    if (this.state === KernelState.created) {
      this.state = KernelState.stopped;
      return;
    }

    if (this.state === KernelState.stopping) {
      return;
    }

    this.state = KernelState.stopping;
    const errors = [];

    await this.events.publishSafe('kernel.stopping', null, { source: 'kernel' });

    if (this.server?.listening) {
      try {
        await new Promise((resolve, reject) => {
          this.server.close((error) => error ? reject(error) : resolve());
        });
      } catch (error) {
        errors.push(error);
      }
    }

    for (const descriptor of [...this.plugins].reverse()) {
      try {
        await this.#stopPlugin(descriptor);
      } catch (error) {
        errors.push(error);
      }
    }

    this.events.clear();
    this.hooks.clear();
    this.startedAt = null;
    this.state = KernelState.stopped;
    this.logger.info('Приложение остановлено');

    if (errors.length > 0) {
      throw new AggregateError(errors, 'Не все компоненты удалось корректно остановить');
    }
  }

  #createPluginContext(descriptor) {
    const pluginName = descriptor.manifest.name;
    const pluginLogger = this.logger.child({ plugin: pluginName });
    const pluginContracts = this.contracts.forPlugin(descriptor.manifest);

    return Object.freeze({
      manifest: descriptor.manifest,
      config: Object.freeze(this.config.plugins.settings[pluginName] ?? {}),
      container: this.container,
      events: this.events,
      hooks: this.hooks,
      contracts: pluginContracts,
      logger: pluginLogger,
      mountRouter: (basePath, router) => {
        if (this.httpFinalized) {
          throw new KernelError('Нельзя подключать маршруты после финализации HTTP-слоя', {
            code: 'HTTP_ALREADY_FINALIZED',
          });
        }

        if (typeof basePath !== 'string' || !basePath.startsWith('/')) {
          throw new TypeError('Базовый путь маршрутизатора должен начинаться с «/»');
        }

        if (typeof router !== 'function') {
          throw new TypeError(`Плагин «${pluginName}» передал некорректный Express Router`);
        }

        this.routeMounts.push({ plugin: pluginName, basePath, router });
      },
    });
  }

  async #rollbackPlugins() {
    for (const descriptor of [...this.plugins].reverse()) {
      await this.#stopPluginSafely(descriptor);
    }
  }

  async #stopPlugin(descriptor) {
    if (!descriptor.context || descriptor.status === 'stopped' || descriptor.status === 'loaded') {
      return;
    }

    await descriptor.instance.stop(descriptor.context);
    this.events.removeOwner(descriptor.manifest.name);
    this.hooks.removeOwner(descriptor.manifest.name);
    descriptor.status = 'stopped';
  }

  async #stopPluginSafely(descriptor) {
    try {
      await this.#stopPlugin(descriptor);
    } catch (error) {
      this.logger.error('Ошибка при остановке плагина', {
        plugin: descriptor.manifest.name,
        error,
      });
    }
  }
}
