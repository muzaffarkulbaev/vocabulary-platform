import { DomainRuleViolation } from '../domain/errors.js';
import { UserValidationError } from './errors.js';

export async function mapDomainError(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DomainRuleViolation) {
      throw new UserValidationError(error.message, error.details);
    }

    throw error;
  }
}
