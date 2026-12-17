import { UserNotFoundError } from '../errors.js';

export class GetUser {
  constructor({ repository }) {
    this.repository = repository;
  }

  async execute(userId) {
    const user = await this.repository.findById(userId);

    if (!user) {
      throw new UserNotFoundError(`Пользователь «${userId}» не найден`);
    }

    return user.toPrimitives();
  }
}
