import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { describe, expect, it } from 'vitest';

import { readCampaign } from './readCampaign';
import { shortLinkRedirects } from './shortLinks';
import { signupOrigin } from './signupOrigin';
import nextConfig from '../../next.config';

function redirectFor(source: string) {
  const redirect = shortLinkRedirects().find((r) => r.source === source);
  if (redirect === undefined) throw new Error(`no redirect for ${source}`);
  return redirect;
}

function originOf(destination: string) {
  const url = new URL(destination, 'https://redzoneboss.com');
  expect(url.pathname).toBe('/');
  const campaign = readCampaign(url.search);
  if (campaign === null) throw new Error(`no campaign in ${destination}`);
  return signupOrigin(campaign);
}

describe('shortLinkRedirects', () => {
  it.each([
    ['/x', 'x'],
    ['/ig', 'instagram'],
  ])('sends %s to the home page with a campaign whose signups count as %s', (source, expected) => {
    expect(originOf(redirectFor(source).destination)).toEqual({
      source: expected,
      utmMedium: 'social',
      utmCampaign: 'perfil',
      utmContent: null,
    });
  });

  it('never redirects permanently', () => {
    expect(shortLinkRedirects().every((r) => !r.permanent)).toBe(true);
  });

  it('is what the site answers', async () => {
    // withPostHogConfig is typed as a plain config, but hands Next an async config function.
    const configFor = nextConfig as unknown as (
      phase: string,
      context: { defaultConfig: NextConfig }
    ) => Promise<NextConfig>;
    const config = await configFor(PHASE_PRODUCTION_BUILD, { defaultConfig: {} });

    expect(await config.redirects?.()).toEqual(shortLinkRedirects());
  });
});
