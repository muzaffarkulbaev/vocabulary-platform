import { Email } from '../../domain/value-objects/Email.js';
import { UserConflictError, UserNotFoundError, UserValidationError } from '../errors.js';
import { mapDomainError } from '../mapDomainError.js';

export class UpdateUser {
  constructor({ repository, eventPublisher, clock }) {
    this.repository = repository;
    this.eventPublisher = eventPublisher;
    this.clock = clock;
  }

  async execute(userId, command) {
    return mapDomainError(async () => {
      const user = await this.repository.findById(userId);

      if (!user) {
        throw new UserNotFoundError(`Пользователь «${userId}» не найден`);
      }

      if (command.name === undefined && command.email === undefined) {
        throw new UserValidationError('Передайте хотя бы одно изменяемое поле', {
          allowedFields: ['name', 'email'],
        });
      }

      const now = this.clock();

      if (command.email !== undefined) {
        const email = new Email(command.email);
        const duplicate = await this.repository.findByEmail(email.toString());

        if (duplicate && duplicate.toPrimitives().id !== userId) {
          throw new UserConflictError(`Пользователь с email «${email}» уже существует`);
        }

        user.changeEmail(email, now);
      }

      if (command.name !== undefined) {
        user.rename(command.name, now);
      }

      await this.repository.save(user);
      await this.eventPublisher.publishAll(user.pullDomainEvents());
      return user.toPrimitives();
    });
  }
}
