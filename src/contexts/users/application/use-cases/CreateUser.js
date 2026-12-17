import { User } from '../../domain/entities/User.js';
import { Email } from '../../domain/value-objects/Email.js';
import { UserConflictError } from '../errors.js';
import { mapDomainError } from '../mapDomainError.js';

export class CreateUser {
  constructor({ repository, eventPublisher, idGenerator, clock }) {
    this.repository = repository;
    this.eventPublisher = eventPublisher;
    this.idGenerator = idGenerator;
    this.clock = clock;
  }

  async execute(command) {
    return mapDomainError(async () => {
      const email = new Email(command.email);

      if (await this.repository.findByEmail(email.toString())) {
        throw new UserConflictError(`Пользователь с email «${email}» уже существует`);
      }

      const user = User.create({
        id: this.idGenerator(),
        name: command.name,
        email,
        now: this.clock(),
      });

      await this.repository.save(user);
      await this.eventPublisher.publishAll(user.pullDomainEvents());
      return user.toPrimitives();
    });
  }
}
