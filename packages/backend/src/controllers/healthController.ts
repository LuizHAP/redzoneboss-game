import { Request, Response } from 'express';
import { APP_NAME, APP_VERSION } from '@endzone/shared/constants/app';

/**
 * Get basic health status
 * @route GET /api/health
 */
export function getHealth(_req: Request, res: Response): void {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      app: APP_NAME,
      version: APP_VERSION,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * Check if the service is ready to accept traffic
 * @route GET /api/health/ready
 */
export function getReadiness(_req: Request, res: Response): void {
  // Add readiness checks here (database connection, etc.)
  const checks = {
    server: 'ok',
    // Add more checks as needed:
    // database: checkDatabase() ? 'ok' : 'fail',
    // cache: checkCache() ? 'ok' : 'fail',
  };

  const allPassing = Object.values(checks).every((status) => status === 'ok');

  res.status(allPassing ? 200 : 503).json({
    success: allPassing,
    data: {
      ready: allPassing,
      checks,
    },
  });
}

/**
 * Check if the service is alive (liveness probe)
 * @route GET /api/health/live
 */
export function getLiveness(_req: Request, res: Response): void {
  res.json({
    success: true,
    data: {
      live: true,
    },
  });
}
