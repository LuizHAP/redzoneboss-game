import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E config — drives the REAL app through the browser.
 *
 * The frontend is the Vite app served on :5173, started here with
 * VITE_E2E_AUTH=1 so the AuthProvider uses a deterministic in-memory session
 * (no Supabase) — see packages/frontend/src/lib/auth.tsx. The backend is the
 * real Express API on :3001 (reused if already running).
 *
 * The live-game specs mutate shared backend game state, so tests run serially
 * (workers: 1) for determinism.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:5173',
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
      command: 'npm run dev:backend',
      url: 'http://localhost:3001/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      // Started fresh so VITE_E2E_AUTH always applies (a plain dev server would
      // not have the test-auth flag). Requires :5173 to be free.
      command: 'npm run dev:frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: false,
      timeout: 120 * 1000,
      env: {
        VITE_E2E_AUTH: '1',
        VITE_API_URL: 'http://localhost:3001/api',
      },
    },
  ],
});
