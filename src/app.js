import { loadConfig } from './config/loadConfig.js';
import { createLogger } from './core/createLogger.js';
import { Kernel } from './core/Kernel.js';

export function createKernel(configOverrides = {}) {
  const config = loadConfig(configOverrides);
  const logger = createLogger({ level: config.logging.level });
  return new Kernel({ config, logger });
}
