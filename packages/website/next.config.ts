import path from 'node:path';

import { loadEnvConfig } from '@next/env';
import { withPostHogConfig } from '@posthog/nextjs-config';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

import { assertLocalSupabase } from './lib/assertLocalSupabase';
import { shortLinkRedirects } from './lib/campaign/shortLinks';
import { isPresent } from './lib/isPresent';
import { playNoindexHeaders } from './lib/playNoindexHeaders';

const repositoryRoot = path.resolve(__dirname, '../..');
const postHogPersonalApiKey = process.env.POSTHOG_PERSONAL_API_KEY;
const postHogReleaseVersion = process.env.POSTHOG_RELEASE_VERSION;

function nextConfig(phase: string): NextConfig {
  const isDevelopmentServer = phase === PHASE_DEVELOPMENT_SERVER;

  // The repository keeps its env files at the root, and Next only reads the site's folder. Next has
  // already loaded that folder, so the reload is forced to read the root instead.
  loadEnvConfig(repositoryRoot, isDevelopmentServer, console, true);
  if (isDevelopmentServer) {
    assertLocalSupabase(process.env);
  }

  return {
    cacheComponents: true,
    headers: async () => playNoindexHeaders(),
    images: {
      qualities: [75, 90],
    },
    outputFileTracingIncludes: { '/card/[cardId]/image/[format]': ['./assets/fonts/**/*'] },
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

// Without the key (local builds, `yarn ci:local`) the build is the same as before: no source maps
// are made nor uploaded. `symbol-set` because the plugin's default `event` mode needs a newer
// posthog-js than the site's.
export default withPostHogConfig(nextConfig, {
  personalApiKey: postHogPersonalApiKey ?? '',
  projectId: '289673',
  sourcemaps: {
    enabled: isPresent(postHogPersonalApiKey),
    releaseName: 'redzone-boss-website',
    ...(isPresent(postHogReleaseVersion) ? { releaseVersion: postHogReleaseVersion } : {}),
    releaseMode: 'symbol-set',
    deleteAfterUpload: true,
  },
});
