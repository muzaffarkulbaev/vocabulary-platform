import type { ErrorRequestHandler } from 'express';
import type pino from 'pino';
import { ZodError } from 'zod';
import type { AppError } from '../../shared/errors.js';
import { badRequest, toAppError, unprocessable } from '../../shared/errors.js';

export function errorHandler(logger: pino.Logger, nodeEnv: string): ErrorRequestHandler {
  return (error, req, res, _next) => {
    const appError = normalizeError(error);
    if (appError.status >= 500) {
      logger.error({ err: error, requestId: req.requestId }, 'Unhandled request error');
    }
    if (typeof appError.details.retryAfterSeconds === 'number') {
      res.setHeader('Retry-After', Math.ceil(appError.details.retryAfterSeconds).toString());
    }
    res.status(appError.status).json({
      error: {
        code: appError.code,
        message:
          appError.expose || nodeEnv !== 'production' ? appError.message : 'Internal server error',
        details: appError.details,
        requestId: req.requestId
      }
    });
  };
}

function normalizeError(error: unknown): AppError {
  if (error instanceof ZodError) {
    return unprocessable('VALIDATION_ERROR', 'Validation failed', {
      issues: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return badRequest('MALFORMED_JSON', 'Malformed JSON payload');
  }
  return toAppError(error);
}
