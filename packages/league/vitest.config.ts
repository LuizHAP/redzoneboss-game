import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    ...(process.env.CI === undefined ? { maxWorkers: '50%' } : {}),
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['node_modules'],
    clearMocks: true,
    // Every test database applies all of supabase/migrations to a fresh PGlite.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
