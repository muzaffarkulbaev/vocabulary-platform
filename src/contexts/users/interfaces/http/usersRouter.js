import { Router } from 'express';

export function createUsersRouter({ users }) {
  const router = Router();

  router.get('/', async (_request, response) => {
    response.json({ data: await users.listUsers() });
  });

  router.get('/:userId', async (request, response) => {
    response.json({ data: await users.getUserById(request.params.userId) });
  });

  router.post('/', async (request, response) => {
    const user = await users.createUser(request.body ?? {});
    response.status(201).json({ data: user });
  });

  router.patch('/:userId', async (request, response) => {
    const user = await users.updateUser(request.params.userId, request.body ?? {});
    response.json({ data: user });
  });

  router.delete('/:userId', async (request, response) => {
    await users.deleteUser(request.params.userId);
    response.status(204).end();
  });

  return router;
}
