import { randomUUID } from 'node:crypto';
import express from 'express';
import { ApplicationError, NotFoundError } from '../core/errors.js';
import { CORE_TOKENS } from '../core/tokens.js';

export function createHttpApp({ container, config, logger }) {
  const app = express();

  app.disable('x-powered-by');

  app.use((request, response, next) => {
    const requestId = request.get('x-request-id') || randomUUID();
    const startedAt = process.hrtime.bigint();
    const scope = container.createScope(`request:${requestId}`);

    scope.registerValue(CORE_TOKENS.httpRequest, request);
    scope.registerValue(CORE_TOKENS.httpResponse, response);

    request.id = requestId;
    request.scope = scope;
    response.setHeader('x-request-id', requestId);

    response.once('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      logger.info('HTTP-запрос завершён', {
        requestId,
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      });
    });

    next();
  });

  app.use(express.json({ limit: config.http.jsonLimit }));

  return app;
}

export function finalizeHttpApp(app, { config, logger }) {
  app.use((request, _response, next) => {
    next(new NotFoundError(`Маршрут ${request.method} ${request.originalUrl} не найден`));
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) {
      return next(error);
    }

    const normalizedError = error?.type === 'entity.parse.failed'
      ? new ApplicationError('Тело запроса содержит некорректный JSON', {
          code: 'INVALID_JSON',
          statusCode: 400,
        })
      : error;
    const statusCode = Number.isInteger(normalizedError?.statusCode)
      ? normalizedError.statusCode
      : 500;
    const isInternalError = statusCode >= 500;
    const exposeInternalError = config.app.environment !== 'production';

    if (isInternalError) {
      logger.error('Необработанная ошибка HTTP-запроса', {
        requestId: request.id,
        method: request.method,
        path: request.originalUrl,
        error: normalizedError,
      });
    }

    const body = {
      error: {
        code: normalizedError?.code ?? 'INTERNAL_SERVER_ERROR',
        message: isInternalError && !exposeInternalError
          ? 'Внутренняя ошибка сервера'
          : normalizedError?.message ?? 'Внутренняя ошибка сервера',
        requestId: request.id,
      },
    };

    if (normalizedError?.details !== undefined && (!isInternalError || exposeInternalError)) {
      body.error.details = normalizedError.details;
    }

    response.status(statusCode).json(body);
  });
}
