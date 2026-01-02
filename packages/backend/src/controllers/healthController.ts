import { Request, Response, NextFunction } from 'express';
import { APP_NAME, APP_VERSION } from '@endzone/shared/constants/app';

/**
 * Health Controller
 * Handles health check endpoints for the API
 */
export class HealthController {
  /**
   * Get basic health status
   */
  static getHealth = (_req: Request, res: Response, _next: NextFunction): void => {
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
  };

  /**
   * Check if the service is ready to accept traffic
   */
  static getReadiness = (_req: Request, res: Response, _next: NextFunction): void => {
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
  };

  /**
   * Check if the service is alive (liveness probe)
   */
  static getLiveness = (_req: Request, res: Response, _next: NextFunction): void => {
    res.json({
      success: true,
      data: {
        live: true,
      },
    });
  };
}

export default HealthController;
