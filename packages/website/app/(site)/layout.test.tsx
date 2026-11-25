import { describe, expect, it, vi } from 'vitest';

import { metadata } from './layout';

vi.mock('@next/third-parties/google', () => ({
  GoogleAnalytics: () => null,
  GoogleTagManager: () => null,
}));
vi.mock('@/components/postHogProvider/postHogProvider', () => ({
  PostHogPageView: () => null,
  PostHogProvider: () => null,
}));
vi.mock('@/components/siteShell/siteShell', () => ({ SiteShell: () => null }));
vi.mock('@/components/structuredData/structuredData', () => ({ StructuredData: () => null }));
vi.mock('@/components/campaignCapture/campaignCapture', () => ({ CampaignCapture: () => null }));

describe('the site layout metadata', () => {
  it('carries no keywords meta', () => {
    expect(metadata).not.toHaveProperty('keywords');
  });

  it('keeps the rest of the head', () => {
    expect(metadata).toMatchObject({
      authors: [{ name: 'Redzone Boss' }],
      creator: 'Redzone Boss',
      publisher: 'Redzone Boss',
      formatDetection: { email: true, telephone: false },
      verification: { google: '5uw1hL7d3BfsjE7ev_iSDfVbv9k9ZxHiB8NZynsWY14' },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
    });
    expect(metadata.other).toHaveProperty('contact:email');
  });
});
