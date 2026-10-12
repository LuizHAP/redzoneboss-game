/**
 * Navigation E2E — every primary route renders for an authenticated user with a
 * selected franchise. Validates the real URL surfaces each page.
 */
import { test, expect } from '@playwright/test';

import { loginWithTeam } from './helpers';

test.describe('Authenticated navigation', () => {
  test.beforeEach(async ({ page, request }) => {
    await loginWithTeam(page, request);
  });

  test('dashboard renders', async ({ page }) => {
    await page.goto('/play/dashboard');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });

  test('roster renders', async ({ page }) => {
    await page.goto('/play/roster');
    await expect(page.getByTestId('roster-page')).toBeVisible();
  });

  test('schedule renders', async ({ page }) => {
    await page.goto('/play/schedule');
    await expect(page.getByTestId('schedule-page')).toBeVisible();
  });

  test('standings renders', async ({ page }) => {
    await page.goto('/play/standings');
    await expect(page.getByTestId('standings-page')).toBeVisible();
  });

  test('profile renders', async ({ page }) => {
    await page.goto('/play/profile');
    await expect(page.getByTestId('profile-page')).toBeVisible();
  });

  test('about and help render', async ({ page }) => {
    await page.goto('/play/about');
    await expect(
      page.getByRole('heading', { level: 1, name: /About Redzone Boss/i })
    ).toBeVisible();
    await page.goto('/play/help');
    await expect(
      page.getByRole('heading', { level: 1, name: /Help & Quick Start Guide/i })
    ).toBeVisible();
  });
});
