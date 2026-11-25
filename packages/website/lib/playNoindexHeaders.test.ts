import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { describe, expect, it } from 'vitest';

import { playNoindexHeaders } from './playNoindexHeaders';
import nextConfig from '../next.config';
import { config as proxyConfig } from '../proxy';

describe('playNoindexHeaders', () => {
  it.each(['/play', '/play/:path*'])('marks %s noindex, nofollow', (source) => {
    expect(playNoindexHeaders()).toContainEqual({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    });
  });

  it('covers only the game, the same /play entries as the proxy', () => {
    const proxyPlay = proxyConfig.matcher.filter((m) => m.startsWith('/play'));

    expect(playNoindexHeaders().map((rule) => rule.source)).toEqual(proxyPlay);
  });

  it('is what the site answers', async () => {
    const configFor = nextConfig as unknown as (
      phase: string,
      context: { defaultConfig: NextConfig }
    ) => Promise<NextConfig>;
    const config = await configFor(PHASE_PRODUCTION_BUILD, { defaultConfig: {} });

    expect(await config.headers?.()).toEqual(playNoindexHeaders());
  });
});
