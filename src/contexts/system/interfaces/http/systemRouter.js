import { Router } from 'express';

export function createHealthRouter({ runtime }) {
  const router = Router();

  router.get('/', (_request, response) => {
    response.json({
      data: {
        status: 'ok',
        kernelState: runtime.getState(),
        uptimeSeconds: runtime.getUptimeSeconds(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  return router;
}

export function createSystemRouter({ runtime }) {
  const router = Router();

  router.get('/plugins', (_request, response) => {
    response.json({ data: runtime.getPlugins() });
  });

  router.get('/contracts', (_request, response) => {
    response.json({ data: runtime.getContracts() });
  });

  return router;
}
