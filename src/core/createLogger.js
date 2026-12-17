const LEVELS = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: Number.POSITIVE_INFINITY,
});

function normalizeContext(context) {
  if (context instanceof Error) {
    return {
      error: {
        name: context.name,
        message: context.message,
        stack: context.stack,
        code: context.code,
      },
    };
  }

  if (!context || typeof context !== 'object') {
    return context === undefined ? {} : { value: context };
  }

  const normalized = {};

  for (const [key, value] of Object.entries(context)) {
    normalized[key] = value instanceof Error
      ? {
          name: value.name,
          message: value.message,
          stack: value.stack,
          code: value.code,
        }
      : value;
  }

  return normalized;
}

export function createLogger({ level = 'info', bindings = {} } = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;

  const write = (entryLevel, message, context) => {
    if (LEVELS[entryLevel] < threshold) {
      return;
    }

    const entry = {
      time: new Date().toISOString(),
      level: entryLevel,
      ...bindings,
      ...normalizeContext(context),
      message,
    };

    const output = JSON.stringify(entry);
    const sink = entryLevel === 'error' ? console.error : console.log;
    sink(output);
  };

  return Object.freeze({
    debug: (message, context) => write('debug', message, context),
    info: (message, context) => write('info', message, context),
    warn: (message, context) => write('warn', message, context),
    error: (message, context) => write('error', message, context),
    child: (childBindings) => createLogger({
      level,
      bindings: { ...bindings, ...childBindings },
    }),
  });
}
