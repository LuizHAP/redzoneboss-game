/**
 * Franchise-selection E2E — pick a team through the real UI and confirm it
 * persists for the authenticated user.
 */
import { test, expect } from '@playwright/test';

import { clearUserTeam, login } from './helpers';

test.describe('Franchise selection', () => {
  test('selecting a franchise persists and unlocks the dashboard', async ({ page, request }) => {
    // Start from a clean slate (tests share one backend user).
    await clearUserTeam(request);
    await login(page);

    await page.goto('/jogar/franchise');
    await expect(page.getByTestId('franchise-page')).toBeVisible();

    // Open the first team's details and select it.
    await page.locator('[data-tutorial-target="team-card"]').first().click();
    await expect(page.getByTestId('team-details-modal')).toBeVisible();
    await page.getByTestId('select-franchise-button').click();

    // Selection routes to the dashboard...
    await expect(page.getByTestId('dashboard-page')).toBeVisible();

    // ...and survives a reload (no bounce back to the franchise picker).
    await page.reload();
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });
});
