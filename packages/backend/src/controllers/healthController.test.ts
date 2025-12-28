/**
 * Health Controller Tests
 *
 * Unit tests for the health check endpoints.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HealthController } from './healthController';
import { createMockContext } from '../__tests__/helpers';

// Mock the shared package
vi.mock('@endzone/shared', () => ({
  APP_NAME: 'Endzone Simulator',
  APP_VERSION: '1.0.0',
}));

describe('HealthController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getHealth', () => {
    it('should return healthy status with app info', () => {
      const { req, res, next } = createMockContext();

      HealthController.getHealth(req, res, next);

      expect(res._json).toBeDefined();
      const response = res._json as {
        success: boolean;
        data: {
          status: string;
          app: string;
          version: string;
          uptime: number;
          timestamp: string;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.status).toBe('healthy');
      expect(response.data.app).toBe('Endzone Simulator');
      expect(response.data.version).toBe('1.0.0');
      expect(typeof response.data.uptime).toBe('number');
      expect(response.data.timestamp).toBeDefined();
    });

    it('should include a valid ISO timestamp', () => {
      const { req, res, next } = createMockContext();

      HealthController.getHealth(req, res, next);

      const response = res._json as {
        data: { timestamp: string };
      };
      const timestamp = new Date(response.data.timestamp);

      expect(timestamp.toISOString()).toBe(response.data.timestamp);
    });
  });

  describe('getReadiness', () => {
    it('should return ready status when all checks pass', () => {
      const { req, res, next } = createMockContext();

      HealthController.getReadiness(req, res, next);

      expect(res._status).toBe(200);
      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: {
          ready: boolean;
          checks: Record<string, string>;
        };
      };

      expect(response.success).toBe(true);
      expect(response.data.ready).toBe(true);
      expect(response.data.checks.server).toBe('ok');
    });

    it('should return the correct check statuses', () => {
      const { req, res, next } = createMockContext();

      HealthController.getReadiness(req, res, next);

      const response = res._json as {
        data: { checks: Record<string, string> };
      };

      expect(response.data.checks).toHaveProperty('server');
    });
  });

  describe('getLiveness', () => {
    it('should return live status', () => {
      const { req, res, next } = createMockContext();

      HealthController.getLiveness(req, res, next);

      expect(res._json).toBeDefined();

      const response = res._json as {
        success: boolean;
        data: { live: boolean };
      };

      expect(response.success).toBe(true);
      expect(response.data.live).toBe(true);
    });
  });
});
