class UserApplicationError extends Error {
  constructor(message, { code, statusCode, details } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class UserValidationError extends UserApplicationError {
  constructor(message, details) {
    super(message, { code: 'VALIDATION_ERROR', statusCode: 400, details });
  }
}

export class UserNotFoundError extends UserApplicationError {
  constructor(message) {
    super(message, { code: 'NOT_FOUND', statusCode: 404 });
  }
}

export class UserConflictError extends UserApplicationError {
  constructor(message) {
    super(message, { code: 'CONFLICT', statusCode: 409 });
  }
}
