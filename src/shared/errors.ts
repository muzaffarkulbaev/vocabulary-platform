export type ErrorDetails = Record<string, unknown>;

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetails;
  readonly expose: boolean;

  constructor(status: number, code: string, message: string, details: ErrorDetails = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = status < 500;
  }
}

export const badRequest = (code: string, message: string, details?: ErrorDetails) =>
  new AppError(400, code, message, details);

export const unauthorized = (message = 'Authentication required', code = 'UNAUTHORIZED') =>
  new AppError(401, code, message);

export const forbidden = (message = 'Forbidden', code = 'FORBIDDEN') =>
  new AppError(403, code, message);

export const notFound = (code: string, message: string, details?: ErrorDetails) =>
  new AppError(404, code, message, details);

export const conflict = (code: string, message: string, details?: ErrorDetails) =>
  new AppError(409, code, message, details);

export const unprocessable = (code: string, message: string, details?: ErrorDetails) =>
  new AppError(422, code, message, details);

export const tooManyRequests = (message = 'Too many requests', details?: ErrorDetails) =>
  new AppError(429, 'RATE_LIMITED', message, details);

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return badRequest('MALFORMED_JSON', 'Malformed JSON payload');
  }
  return new AppError(500, 'INTERNAL_SERVER_ERROR', 'Internal server error');
}
