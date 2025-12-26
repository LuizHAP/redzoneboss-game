import { Router } from 'express';
import { APP_NAME, APP_VERSION } from '@endzone/shared';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'healthy',
    app: APP_NAME,
    version: APP_VERSION,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get('/ready', (_req, res) => {
  // Add readiness checks here (database connection, etc.)
  res.json({
    ready: true,
    checks: {
      server: 'ok',
    },
  });
});

healthRouter.get('/live', (_req, res) => {
  res.json({
    live: true,
  });
});
