import { Router } from 'express';

export function createAuditRouter({ auditLog }) {
  const router = Router();

  router.get('/', async (request, response) => {
    const data = await auditLog.listEntries({ limit: request.query.limit });
    response.json({ data });
  });

  return router;
}
