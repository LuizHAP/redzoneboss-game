import path from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: [
      'src/**/*.test.{ts,tsx}',
      'src/**/*.spec.{ts,tsx}',
      'electron/**/*.test.ts',
      'electron/**/*.spec.ts',
    ],
    // `electron` used to be excluded wholesale, which also hid any test living next to
    // the main-process code. Only the compiled output needs excluding.
    exclude: ['node_modules', 'dist', 'electron/dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.spec.{ts,tsx}',
        'src/routeTree.gen.ts',
        'src/main.tsx',
        'src/vite-env.d.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
    setupFiles: ['./src/__tests__/setup.tsx'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // electron/main.ts dynamically imports this, and the backend maps the specifier
      // to its dist/ build output. Vite resolves dynamic imports at transform time, so
      // without the stub the electron test only passes when packages/backend has
      // already been built — green locally, red in CI, where test runs before build.
      '@endzone/backend/db/electron-db-init': path.resolve(
        __dirname,
        './electron/testStubs/backendDbInit.ts'
      ),
    },
  },
});
