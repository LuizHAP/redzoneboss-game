import path from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      // Next resolves `server-only` to this empty module on the server; the screens' tests import
      // the game's Server Actions as plain modules.
      'server-only': require.resolve('next/dist/compiled/server-only/empty.js'),
      '@game': path.resolve(__dirname, './game'),
      '@admin': path.resolve(__dirname, './admin'),
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    ...(process.env.CI === undefined ? { maxWorkers: '50%' } : {}),
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['game/**/*.{ts,tsx}'],
      exclude: ['game/**/*.test.{ts,tsx}', 'game/__tests__/**'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'site',
          environment: 'node',
          include: ['{app,components,lib}/**/*.test.{ts,tsx}', '*.test.ts', 'scripts/**/*.test.ts'],
          exclude: ['app/play/**', 'node_modules/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'game',
          environment: 'jsdom',
          globals: true,
          include: [
            'game/**/*.test.{ts,tsx}',
            'app/play/**/*.test.{ts,tsx}',
            'admin/**/*.test.{ts,tsx}',
          ],
          exclude: ['game/server/**', 'admin/server/**', 'node_modules/**'],
          setupFiles: ['./game/__tests__/setup.tsx'],
        },
      },
      {
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: ['game/server/**/*.test.ts', 'admin/server/**/*.test.ts'],
          setupFiles: ['./game/server/testing/serverTestSetup.ts'],
          // Every test database applies all of supabase/migrations to a fresh PGlite.
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
