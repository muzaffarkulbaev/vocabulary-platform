import { UserNotFoundError } from '../errors.js';

export class DeleteUser {
  constructor({ repository, eventPublisher, clock }) {
    this.repository = repository;
    this.eventPublisher = eventPublisher;
    this.clock = clock;
  }

  async execute(userId) {
    const user = await this.repository.findById(userId);

    if (!user) {
      throw new UserNotFoundError(`Пользователь «${userId}» не найден`);
    }

    user.markDeleted(this.clock());
    await this.repository.delete(userId);
    await this.eventPublisher.publishAll(user.pullDomainEvents());
  }
}
