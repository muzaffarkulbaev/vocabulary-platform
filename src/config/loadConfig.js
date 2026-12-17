import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultPluginsDirectory = path.resolve(currentDirectory, '../contexts');

function readInteger(
  value,
  fallback,
  { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}
) {
  const parsed = Number.parseInt(value ?? '', 10);

  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return fallback;
  }

  return parsed;
}

function readList(value) {
  return String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function deepMerge(base, overrides) {
  if (!isPlainObject(overrides)) {
    return overrides === undefined ? base : overrides;
  }

  const result = { ...base };

  for (const [key, value] of Object.entries(overrides)) {
    result[key] =
      isPlainObject(value) && isPlainObject(base?.[key]) ? deepMerge(base[key], value) : value;
  }

  return result;
}

function deepFreeze(value) {
  if (!isPlainObject(value) && !Array.isArray(value)) {
    return value;
  }

  for (const nestedValue of Object.values(value)) {
    deepFreeze(nestedValue);
  }

  return Object.freeze(value);
}

export function loadConfig(overrides = {}) {
  const baseConfig = {
    app: {
      name: 'express-microkernel-starter',
      environment: process.env.NODE_ENV ?? 'development'
    },
    http: {
      host: process.env.HOST ?? '127.0.0.1',
      port: readInteger(process.env.PORT, 3000, { min: 0, max: 65_535 }),
      jsonLimit: '1mb'
    },
    logging: {
      level: process.env.LOG_LEVEL ?? 'info'
    },
    plugins: {
      directory: defaultPluginsDirectory,
      disabled: readList(process.env.DISABLED_PLUGINS),
      settings: {
        audit: {
          maxEntries: readInteger(process.env.AUDIT_MAX_ENTRIES, 1_000, { min: 1, max: 100_000 })
        }
      }
    }
  };

  return deepFreeze(deepMerge(baseConfig, overrides));
}
