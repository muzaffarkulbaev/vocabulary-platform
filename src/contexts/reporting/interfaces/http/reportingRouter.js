import { Router } from 'express';

export function createReportingRouter({ buildSystemSummary }) {
  const router = Router();

  router.get('/summary', async (_request, response) => {
    response.json({ data: await buildSystemSummary.execute() });
  });

  return router;
}
