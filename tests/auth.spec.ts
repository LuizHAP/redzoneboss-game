/**
 * Auth E2E — the login and signup pages render.
 */
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('login page renders its form', async ({ page }) => {
    await page.goto('/play/login');
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-password')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
    await expect(page.getByTestId('signup-link')).toBeVisible();
  });

  test('signup page renders', async ({ page }) => {
    await page.goto('/play/signup');
    await expect(page).toHaveURL(/\/play\/signup/);
    await expect(page.getByTestId('signup-email')).toBeVisible();
  });
});
