import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';

export function validate(schemas: { body?: ZodSchema; params?: ZodSchema; query?: ZodSchema }) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (schemas.body) {
      req.body = schemas.body.parse(req.body);
    }
    if (schemas.params) {
      req.params = schemas.params.parse(req.params) as Record<string, string>;
    }
    if (schemas.query) {
      const query = schemas.query.parse(req.query) as typeof req.query;
      Object.defineProperty(req, 'query', {
        configurable: true,
        enumerable: true,
        value: query,
        writable: true
      });
    }
    next();
  };
}
