export class UserRepository {
  async list() {
    throw new Error('UserRepository.list() must be implemented');
  }

  async findById(_id) {
    throw new Error('UserRepository.findById() must be implemented');
  }

  async findByEmail(_email) {
    throw new Error('UserRepository.findByEmail() must be implemented');
  }

  async save(_user) {
    throw new Error('UserRepository.save() must be implemented');
  }

  async delete(_id) {
    throw new Error('UserRepository.delete() must be implemented');
  }
}
