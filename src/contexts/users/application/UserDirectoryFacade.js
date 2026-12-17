export class UserDirectoryFacade {
  constructor({ createUser, updateUser, deleteUser, getUser, listUsers }) {
    this.createUserUseCase = createUser;
    this.updateUserUseCase = updateUser;
    this.deleteUserUseCase = deleteUser;
    this.getUserUseCase = getUser;
    this.listUsersUseCase = listUsers;
  }

  listUsers() {
    return this.listUsersUseCase.execute();
  }

  getUserById(userId) {
    return this.getUserUseCase.execute(userId);
  }

  createUser(command) {
    return this.createUserUseCase.execute(command);
  }

  updateUser(userId, command) {
    return this.updateUserUseCase.execute(userId, command);
  }

  deleteUser(userId) {
    return this.deleteUserUseCase.execute(userId);
  }
}
