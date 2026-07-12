/**
 * Health Controller Tests
 *
 * Unit tests for the health check endpoints.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

import { getHealth, getReadiness, getLiveness } from './healthController';

import { createMockContext } from '@/tests/helpers/helpers';

// Mock the shared package
vi.mock('@endzone/shared/constants/app', () => ({
  APP_NAME: 'Redzone Boss',
  APP_VERSION: '1.0.0',
}));

describe('healthController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getHealth', () => {
    it('should return healthy status with app info', async () => {
      const { req, res } = createMockContext();

      await getHealth(req, res);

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
      expect(response.data.app).toBe('Redzone Boss');
      expect(response.data.version).toBe('1.0.0');
      expect(typeof response.data.uptime).toBe('number');
      expect(response.data.timestamp).toBeDefined();
    });

    it('should include a valid ISO timestamp', async () => {
      const { req, res } = createMockContext();

      await getHealth(req, res);

      const response = res._json as {
        data: { timestamp: string };
      };
      const timestamp = new Date(response.data.timestamp);

      expect(timestamp.toISOString()).toBe(response.data.timestamp);
    });
  });

  describe('getReadiness', () => {
    it('should return ready status when all checks pass', async () => {
      const { req, res } = createMockContext();

      await getReadiness(req, res);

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

    it('should return the correct check statuses', async () => {
      const { req, res } = createMockContext();

      await getReadiness(req, res);

      const response = res._json as {
        data: { checks: Record<string, string> };
      };

      expect(response.data.checks).toHaveProperty('server');
    });
  });

  describe('getLiveness', () => {
    it('should return live status', async () => {
      const { req, res } = createMockContext();

      await getLiveness(req, res);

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
