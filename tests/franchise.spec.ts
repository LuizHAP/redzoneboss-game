/**
 * Franchise Page E2E Tests
 *
 * Tests for franchise/team management functionality.
 */

import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3001/api';

test.describe('Franchise Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/franchise');
  });

  test('should display franchise page title', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Franchise');
  });

  test('should display list of franchises', async ({ page }) => {
    // Wait for the franchise list to load
    await page.waitForSelector('[data-testid="franchise-list"]', { timeout: 10000 });

    // Check that franchises are displayed
    const franchiseItems = page.locator('[data-testid="franchise-item"]');
    const count = await franchiseItems.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should display franchise details when clicking on a franchise', async ({ page }) => {
    // Wait for and click on the first franchise
    await page.waitForSelector('[data-testid="franchise-item"]', { timeout: 10000 });
    await page.click('[data-testid="franchise-item"]:first-child');

    // Should navigate to franchise detail page
    await expect(page.url()).toContain('/franchise/');
  });

  test('should display team logo and name for each franchise', async ({ page }) => {
    await page.waitForSelector('[data-testid="franchise-item"]', { timeout: 10000 });

    // Check that team names are visible
    const teamNames = page.locator('[data-testid="franchise-name"]');
    const count = await teamNames.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should display conference and division information', async ({ page }) => {
    await page.waitForSelector('[data-testid="franchise-item"]', { timeout: 10000 });

    // Check for conference labels (AFC/NFC)
    const conferenceLabels = page.locator('[data-testid="franchise-conference"]');
    const count = await conferenceLabels.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe('Franchise Detail Page', () => {
  test('should display franchise details', async ({ page }) => {
    // Navigate directly to a franchise detail page
    await page.goto('/franchise/franchise-ne');

    // Wait for content to load
    await page.waitForSelector('[data-testid="franchise-detail"]', { timeout: 10000 });

    // Check for team name
    await expect(page.locator('[data-testid="team-name"]')).toBeVisible();
  });

  test('should display stadium information', async ({ page }) => {
    await page.goto('/franchise/franchise-ne');

    await page.waitForSelector('[data-testid="stadium-info"]', { timeout: 10000 });

    // Check for stadium name
    await expect(page.locator('[data-testid="stadium-name"]')).toBeVisible();
  });

  test('should display team roster', async ({ page }) => {
    await page.goto('/franchise/franchise-ne');

    // Wait for roster section
    await page.waitForSelector('[data-testid="roster-section"]', { timeout: 10000 });

    // Check that players are listed
    const players = page.locator('[data-testid="player-item"]');
    const count = await players.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate back to franchise list', async ({ page }) => {
    await page.goto('/franchise/franchise-ne');

    // Click back button or breadcrumb
    await page.click('[data-testid="back-to-franchises"]');

    await expect(page).toHaveURL('/franchise');
  });
});

test.describe('Franchise API', () => {
  test('should return list of franchises from API', async ({ request }) => {
    const response = await request.get(`${API_URL}/franchises`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.franchises).toBeDefined();
    expect(Array.isArray(body.data.franchises)).toBe(true);
    expect(body.data.count).toBeGreaterThan(0);
  });

  test('should return franchise details by ID', async ({ request }) => {
    const response = await request.get(`${API_URL}/franchises/franchise-ne`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBeDefined();
    expect(body.data.name).toBeDefined();
  });

  test('should return 404 for non-existent franchise', async ({ request }) => {
    const response = await request.get(`${API_URL}/franchises/non-existent`);

    expect(response.status()).toBe(404);

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error).toBeDefined();
  });

  test('should return franchise roster', async ({ request }) => {
    const response = await request.get(`${API_URL}/franchises/franchise-ne/roster`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.roster).toBeDefined();
    expect(Array.isArray(body.data.roster)).toBe(true);
  });

  test('should return stadium information for franchise', async ({ request }) => {
    const response = await request.get(`${API_URL}/franchises/franchise-ne/stadium`);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.stadium).toBeDefined();
  });
});
