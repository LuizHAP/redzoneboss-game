import path from 'node:path';

import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

import { assertLocalSupabase } from './lib/assertLocalSupabase';
import { shortLinkRedirects } from './lib/campaign/shortLinks';

const repositoryRoot = path.resolve(__dirname, '../..');

export default function nextConfig(phase: string): NextConfig {
  const isDevelopmentServer = phase === PHASE_DEVELOPMENT_SERVER;

  // The repository keeps its env files at the root, and Next only reads the site's folder. Next has
  // already loaded that folder, so the reload is forced to read the root instead.
  loadEnvConfig(repositoryRoot, isDevelopmentServer, console, true);
  if (isDevelopmentServer) {
    assertLocalSupabase(process.env);
  }

  return {
    cacheComponents: true,
    images: {
      qualities: [75, 90],
    },
    outputFileTracingRoot: repositoryRoot,
    redirects: async () => shortLinkRedirects(),
    transpilePackages: [
      '@endzone/database',
      '@endzone/engine',
      '@endzone/league',
      '@endzone/shared',
    ],
    turbopack: {
      root: repositoryRoot,
    },
  };
}
