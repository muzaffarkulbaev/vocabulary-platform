export class ApplicationError extends Error {
  constructor(message, { code = 'APPLICATION_ERROR', statusCode = 500, details, cause } = {}) {
    super(message, { cause });
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ValidationError extends ApplicationError {
  constructor(message, details) {
    super(message, { code: 'VALIDATION_ERROR', statusCode: 400, details });
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message = 'Ресурс не найден') {
    super(message, { code: 'NOT_FOUND', statusCode: 404 });
  }
}

export class ConflictError extends ApplicationError {
  constructor(message) {
    super(message, { code: 'CONFLICT', statusCode: 409 });
  }
}

export class KernelError extends ApplicationError {
  constructor(message, { code = 'KERNEL_ERROR', details, cause } = {}) {
    super(message, { code, statusCode: 500, details, cause });
  }
}

export class DependencyResolutionError extends KernelError {
  constructor(message, details) {
    super(message, { code: 'DEPENDENCY_RESOLUTION_ERROR', details });
  }
}

export class PluginLoadError extends KernelError {
  constructor(message, details, cause) {
    super(message, { code: 'PLUGIN_LOAD_ERROR', details, cause });
  }
}

export class ContractError extends KernelError {
  constructor(message, details, cause) {
    super(message, { code: 'CONTRACT_ERROR', details, cause });
  }
}
