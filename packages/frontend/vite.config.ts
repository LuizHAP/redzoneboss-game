import path from 'path';

import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import type { Logger } from 'vite';

// Custom logger to reduce HMR noise while keeping important info
function createQuietLogger(): Logger {
  let loggedError = false;

  return {
    hasWarned: false,
    hasErrorLogged(_error) {
      return loggedError;
    },
    info(msg) {
      // Filter out noisy HMR messages
      if (
        msg.includes('hmr update') ||
        msg.includes('hmr invalidate') ||
        msg.includes('page reload') ||
        msg.includes('force reload') ||
        msg.includes('sync reload')
      ) {
        return;
      }
      // Show important server info
      if (msg.includes('Local:') || msg.includes('Network:') || msg.includes('ready in')) {
        console.log(msg);
      }
    },
    warn(msg) {
      this.hasWarned = true;
      // Still show warnings but without noisy HMR warnings
      if (!msg.includes('Fast Refresh')) {
        console.warn(msg);
      }
    },
    warnOnce(msg) {
      this.hasWarned = true;
      if (!msg.includes('Fast Refresh')) {
        console.warn(msg);
      }
    },
    error(msg) {
      loggedError = true;
      console.error(msg);
    },
    clearScreen() {
      // Don't clear screen
    },
  };
}

// TanStackRouterVite is typed as returning `Plugin | Plugin[]`. Spreading the
// normalised array keeps the config assignable without asserting a type onto it.
const routerPlugin = TanStackRouterVite({
  routeFileIgnorePattern: 'src/routes/(api|__root).tsx',
  generatedRouteTree: 'src/routeTree.gen.ts',
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [...(Array.isArray(routerPlugin) ? routerPlugin : [routerPlugin]), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Load env from monorepo root to access shared env variables
  envDir: path.resolve(__dirname, '../..'),
  server: {
    port: 5173,
    strictPort: false,
    host: true,
  },
  // Reduce HMR logging noise
  customLogger: createQuietLogger(),
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['@tanstack/react-router'],
        },
      },
    },
  },
  base: './',
});
