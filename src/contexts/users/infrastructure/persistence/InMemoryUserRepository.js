import { UserRepository } from '../../domain/repositories/UserRepository.js';
import { User } from '../../domain/entities/User.js';

export class InMemoryUserRepository extends UserRepository {
  #snapshots = new Map();

  async list() {
    return [...this.#snapshots.values()].map((snapshot) => User.rehydrate({ ...snapshot }));
  }

  async findById(id) {
    const snapshot = this.#snapshots.get(id);
    return snapshot ? User.rehydrate({ ...snapshot }) : null;
  }

  async findByEmail(email) {
    const snapshot = [...this.#snapshots.values()].find((item) => item.email === email);
    return snapshot ? User.rehydrate({ ...snapshot }) : null;
  }

  async save(user) {
    const snapshot = user.toPrimitives();
    this.#snapshots.set(snapshot.id, { ...snapshot });
  }

  async delete(id) {
    this.#snapshots.delete(id);
  }
}
