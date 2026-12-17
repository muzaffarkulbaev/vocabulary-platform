import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { paginationQuerySchema } from '../../src/shared/pagination.js';
import { validate } from '../../src/presentation/middleware/validate.js';

describe('validate middleware', () => {
  it('stores coerced query values on Express 5 requests', async () => {
    const app = express();
    app.get('/items', validate({ query: paginationQuerySchema }), (req, res) => {
      res.json({
        limit: req.query.limit,
        limitType: typeof req.query.limit,
        offset: req.query.offset,
        offsetType: typeof req.query.offset
      });
    });

    const response = await request(app).get('/items?limit=30&offset=2').expect(200);

    expect(response.body).toEqual({
      limit: 30,
      limitType: 'number',
      offset: 2,
      offsetType: 'number'
    });
  });
});
