export class ListUsers {
  constructor({ repository }) {
    this.repository = repository;
  }

  async execute() {
    const users = await this.repository.list();
    return users.map((user) => user.toPrimitives());
  }
}
