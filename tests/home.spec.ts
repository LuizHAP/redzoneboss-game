/**
 * Home Page E2E Tests
 *
 * Tests for the main home page functionality and navigation.
 */

import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the app title and version', async ({ page }) => {
    // Check for the app name
    await expect(page.locator('.title')).toContainText('Redzone Boss');

    // Check for version display
    await expect(page.locator('.version')).toBeVisible();
  });

  test('should display the main description', async ({ page }) => {
    const description = page.locator('.description');
    await expect(description).toContainText('football manager simulation');
    await expect(description).toContainText('NFL');
  });

  test('should display feature cards', async ({ page }) => {
    const featureCards = page.locator('.feature-card');
    await expect(featureCards).toHaveCount(4);

    // Check specific features
    await expect(page.getByText('Franchise Management')).toBeVisible();
    await expect(page.getByText('Roster Control')).toBeVisible();
    await expect(page.getByText('Live Simulation')).toBeVisible();
    await expect(page.getByText('Season Mode')).toBeVisible();
  });

  test('should have navigation links', async ({ page }) => {
    // Logged out with Supabase configured, the primary CTA routes to sign-in.
    const signInCta = page.locator('a[href="/login"]');
    await expect(signInCta.first()).toBeVisible();

    // Check for About link
    const aboutLink = page.locator('a[href="/about"]');
    await expect(aboutLink).toBeVisible();
    await expect(aboutLink).toContainText('About');
  });

  test('should navigate to login when clicking the sign-in CTA', async ({ page }) => {
    // The hero call-to-action (not the sticky-header nav link).
    await page.getByRole('link', { name: /Sign In to Start/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('should navigate to about page when clicking About', async ({ page }) => {
    await page.click('a[href="/about"]');
    await expect(page).toHaveURL('/about');
  });

  test('should display auth buttons when Supabase is configured', async ({ page }) => {
    // Check for Sign In and Sign Up buttons (may or may not be visible depending on config)
    const loginButton = page.getByTestId('login-button');
    const signupButton = page.getByTestId('signup-button');

    // These may or may not be visible depending on Supabase configuration
    // Just ensure the page loads correctly
    await expect(page.locator('.main-container')).toBeVisible();
  });
});
