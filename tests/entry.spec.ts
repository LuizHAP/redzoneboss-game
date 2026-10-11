/**
 * Entry E2E — the site leads into the game, and the game's entry sends a visitor
 * without a session to sign in.
 */
import { test, expect } from '@playwright/test';

test.describe('Entry', () => {
  test('the site offers the game to a visitor without a session', async ({ page }) => {
    await page.goto('/');
    const playLinks = page.getByRole('link', { name: 'Jogar' });
    await expect(playLinks.first()).toBeVisible();
    await expect(playLinks.first()).toHaveAttribute('href', '/jogar');
  });

  test("the site's button leads to sign-in without a session", async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Jogar' }).first().click();
    await expect(page).toHaveURL(/\/jogar\/login/);
  });

  test('a game screen asks for a sign-in and comes back to it', async ({ page }) => {
    await page.goto('/jogar/about');
    await expect(page).toHaveURL(/\/jogar\/login\?returnUrl=%2Fjogar%2Fabout/);
  });
});
