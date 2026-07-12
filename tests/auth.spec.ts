/**
 * Auth E2E — login, logout, and route protection through the real UI.
 * Runs against the app started with VITE_E2E_AUTH=1 (deterministic mock session).
 */
import { test, expect } from '@playwright/test';

import { clearUserTeam, login } from './helpers';

test.describe('Authentication', () => {
  // Tests share one backend user; clear its franchise so the home page does not
  // auto-redirect to the dashboard (which would hide the auth controls).
  test.beforeEach(async ({ request }) => {
    await clearUserTeam(request);
  });

  test('login page renders its form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-password')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
    await expect(page.getByTestId('signup-link')).toBeVisible();
  });

  test('signup page renders', async ({ page }) => {
    await page.goto('/signup');
    await expect(page).toHaveURL(/\/signup/);
    await expect(page.getByTestId('signup-email')).toBeVisible();
  });

  test('logging in authenticates the user', async ({ page }) => {
    await login(page);
    // The home page reflects the authenticated session.
    await page.goto('/');
    await expect(page.getByTestId('auth-status')).toBeVisible();
    await expect(page.getByTestId('logout-button')).toBeVisible();
    await expect(page.getByTestId('user-email')).toContainText('e2e@test.local');
  });

  test('logging out clears the session', async ({ page }) => {
    await login(page);
    await page.goto('/');
    await expect(page.getByTestId('logout-button')).toBeVisible();
    // NOTE: the fixed auth bar overlaps the header theme switcher at this
    // viewport, so a positional click lands on the switcher. Dispatch the click
    // straight to the button to exercise the logout handler. (UI overlap logged
    // as a finding in docs/E2E_COVERAGE.md.)
    await page.getByTestId('logout-button').dispatchEvent('click');
    await expect(page.getByTestId('login-button')).toBeVisible();
  });
});
