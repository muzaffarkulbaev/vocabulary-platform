import { randomUUID } from 'node:crypto';
import { Plugin } from '../../core/Plugin.js';
import { CORE_TOKENS } from '../../core/tokens.js';
import { USERS_DIRECTORY_CONTRACT } from '../../contracts/usersDirectory.contract.js';
import { CreateUser } from './application/use-cases/CreateUser.js';
import { DeleteUser } from './application/use-cases/DeleteUser.js';
import { GetUser } from './application/use-cases/GetUser.js';
import { ListUsers } from './application/use-cases/ListUsers.js';
import { UpdateUser } from './application/use-cases/UpdateUser.js';
import { UserDirectoryFacade } from './application/UserDirectoryFacade.js';
import { EventBusDomainEventPublisher } from './infrastructure/messaging/EventBusDomainEventPublisher.js';
import { InMemoryUserRepository } from './infrastructure/persistence/InMemoryUserRepository.js';
import { createUsersRouter } from './interfaces/http/usersRouter.js';
import { USERS_TOKENS } from './tokens.js';

export default class UsersPlugin extends Plugin {
  async register({ container, contracts }) {
    container.registerClass(USERS_TOKENS.repository, InMemoryUserRepository);
    container.registerFactory(USERS_TOKENS.eventPublisher, (resolver) => (
      new EventBusDomainEventPublisher({
        events: resolver.resolve(CORE_TOKENS.events),
      })
    ));
    container.registerFactory(USERS_TOKENS.application, (resolver) => {
      const repository = resolver.resolve(USERS_TOKENS.repository);
      const eventPublisher = resolver.resolve(USERS_TOKENS.eventPublisher);
      const clock = () => new Date().toISOString();

      return new UserDirectoryFacade({
        createUser: new CreateUser({ repository, eventPublisher, idGenerator: randomUUID, clock }),
        updateUser: new UpdateUser({ repository, eventPublisher, clock }),
        deleteUser: new DeleteUser({ repository, eventPublisher, clock }),
        getUser: new GetUser({ repository }),
        listUsers: new ListUsers({ repository }),
      });
    });

    const users = container.resolve(USERS_TOKENS.application);
    contracts.provide(USERS_DIRECTORY_CONTRACT, users);
  }

  async boot({ container, mountRouter }) {
    const users = container.resolve(USERS_TOKENS.application);
    mountRouter('/api/users', createUsersRouter({ users }));
  }
}
