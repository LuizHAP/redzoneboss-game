import { defineConfig, devices } from '@playwright/test';

const inCi = process.env.CI !== undefined && process.env.CI !== '';

/**
 * Playwright E2E config — drives the REAL app through the browser.
 *
 * The game is served by the site app (packages/website) on :3000 under /play,
 * started here with NEXT_PUBLIC_E2E_AUTH=1 so the AuthProvider uses a
 * deterministic in-memory session (no Supabase) — see
 * packages/website/game/lib/auth.tsx. The backend is the real Express API on
 * :3001 (reused if already running).
 *
 * The live-game specs mutate shared backend game state, so tests run serially
 * (workers: 1) for determinism.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: inCi,
  retries: inCi ? 2 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'yarn dev:backend',
      url: 'http://localhost:3001/api/health',
      reuseExistingServer: !inCi,
      timeout: 120 * 1000,
    },
    {
      // Started fresh so NEXT_PUBLIC_E2E_AUTH always applies (a plain dev server
      // would not have the test-auth flag). Requires :3000 to be free.
      command: 'yarn dev:website',
      url: 'http://localhost:3000/play/login',
      reuseExistingServer: false,
      timeout: 120 * 1000,
      env: {
        NEXT_PUBLIC_E2E_AUTH: '1',
        NEXT_PUBLIC_API_URL: 'http://localhost:3001/api',
      },
    },
  ],
});
