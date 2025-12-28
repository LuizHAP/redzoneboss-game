/**
 * Health Check E2E Tests
 *
 * Tests for API health check endpoints.
 */

import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3001/api';

test.describe('Health Check API', () => {
  test('should return healthy status from health endpoint', async ({ request }) => {
    const response = await request.get(`${API_URL}/health`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('healthy');
    expect(body.data.app).toBe('Endzone Simulator');
    expect(body.data.version).toBeDefined();
    expect(body.data.uptime).toBeGreaterThan(0);
    expect(body.data.timestamp).toBeDefined();
  });

  test('should return ready status from readiness endpoint', async ({ request }) => {
    const response = await request.get(`${API_URL}/health/ready`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.ready).toBe(true);
    expect(body.data.checks.server).toBe('ok');
  });

  test('should return live status from liveness endpoint', async ({ request }) => {
    const response = await request.get(`${API_URL}/health/live`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.live).toBe(true);
  });

  test('should return valid ISO timestamp in health response', async ({ request }) => {
    const response = await request.get(`${API_URL}/health`);
    const body = await response.json();

    const timestamp = new Date(body.data.timestamp);
    expect(timestamp.toISOString()).toBe(body.data.timestamp);
  });
});
