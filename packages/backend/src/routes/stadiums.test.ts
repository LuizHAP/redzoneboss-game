import express from 'express';
import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { errorHandler } from '@/middleware/errorHandler';

/**
 * Regression tests for the stadiums router.
 *
 * The router originally registered the async controllers directly
 * (`stadiumsRouter.get('/', getAllStadiums)`). Express 4 ignores the returned
 * promise, so a rejecting controller never reached `errorHandler`: the request
 * hung until the client timed out and the rejection surfaced as an
 * unhandledRejection. Wrapping them in `asyncHandler` forwards the rejection to
 * `next()`.
 *
 * Every other router already used `asyncHandler`; this one was missed, and the
 * `@typescript-eslint/no-misused-promises` rule that would have caught it was
 * inert because `tsconfig.base.json` in `parserOptions.project` broke type
 * resolution repo-wide.
 */

const { getAllStadiums, getStadiumById } = vi.hoisted(() => ({
  getAllStadiums: vi.fn(),
  getStadiumById: vi.fn(),
}));

vi.mock('@/controllers/franchiseController/franchiseController', () => ({
  getAllStadiums,
  getStadiumById,
}));

async function loadRouter() {
  const { stadiumsRouter } = await import('./stadiums');
  const app = express();
  app.use('/api/stadiums', stadiumsRouter);
  app.use(errorHandler);
  return app;
}

describe('stadiumsRouter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forwards a rejected GET / controller to the error middleware', async () => {
    getAllStadiums.mockRejectedValue(new Error('stadium lookup exploded'));
    const app = await loadRouter();

    const response = await request(app).get('/api/stadiums');

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({ success: false });
    expect(getAllStadiums).toHaveBeenCalledTimes(1);
  });

  it('forwards a rejected GET /:id controller to the error middleware', async () => {
    getStadiumById.mockRejectedValue(new Error('stadium lookup exploded'));
    const app = await loadRouter();

    const response = await request(app).get('/api/stadiums/stadium-1');

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({ success: false });
    expect(getStadiumById).toHaveBeenCalledTimes(1);
  });

  it('still serves a resolving controller normally', async () => {
    getAllStadiums.mockImplementation((_req: unknown, res: express.Response) => {
      res.status(200).json({ success: true, data: [] });
      return Promise.resolve();
    });
    const app = await loadRouter();

    const response = await request(app).get('/api/stadiums');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, data: [] });
  });
});
