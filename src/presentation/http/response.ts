import type { Response } from 'express';

export function ok(res: Response, data: unknown, meta: Record<string, unknown> = {}) {
  return res.status(200).json({ data, meta });
}

export function created(res: Response, data: unknown, meta: Record<string, unknown> = {}) {
  return res.status(201).json({ data, meta });
}

export function accepted(res: Response, data: unknown, meta: Record<string, unknown> = {}) {
  return res.status(202).json({ data, meta });
}

export function noContent(res: Response) {
  return res.status(204).send();
}
