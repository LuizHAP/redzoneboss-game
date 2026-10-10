/**
 * Auth E2E — login, logout, and route protection through the real UI.
 * Runs against the app started with NEXT_PUBLIC_E2E_AUTH=1 (deterministic mock session).
 */
import { test, expect } from '@playwright/test';

import { clearUserTeam, login } from './helpers';

test.describe('Authentication', () => {
  // Tests share one backend user; clear its franchise so its entry is predictable.
  test.beforeEach(async ({ request }) => {
    await clearUserTeam(request);
  });

  test('login page renders its form', async ({ page }) => {
    await page.goto('/jogar/login');
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-password')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
    await expect(page.getByTestId('signup-link')).toBeVisible();
  });

  test('signup page renders', async ({ page }) => {
    await page.goto('/jogar/signup');
    await expect(page).toHaveURL(/\/jogar\/signup/);
    await expect(page.getByTestId('signup-email')).toBeVisible();
  });

  test('logging in authenticates the user', async ({ page }) => {
    await login(page);
    // Without a franchise, the game's entry sends the signed-in player to franchise selection.
    await page.goto('/jogar');
    await expect(page).toHaveURL(/\/jogar\/franchise/);
    await expect(page.getByTestId('logout-button')).toBeVisible();
  });

  test('logging out clears the session', async ({ page }) => {
    await login(page);
    await page.goto('/jogar/franchise');
    await page.getByTestId('logout-button').click();
    // Signing out lands on the site's home page, and the game asks for a sign-in again.
    await expect(page).toHaveURL('/');
    await page.goto('/jogar');
    await expect(page).toHaveURL(/\/jogar\/login/);
  });
});
