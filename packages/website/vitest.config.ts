import path from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@game': path.resolve(__dirname, './game'),
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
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
          exclude: ['app/jogar/**', 'node_modules/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'game',
          environment: 'jsdom',
          globals: true,
          include: ['game/**/*.test.{ts,tsx}', 'app/jogar/**/*.test.{ts,tsx}'],
          setupFiles: ['./game/__tests__/setup.tsx'],
        },
      },
    ],
  },
});
