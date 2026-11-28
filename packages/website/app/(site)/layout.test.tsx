import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import SiteLayout, { metadata } from './layout';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';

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
vi.mock('@/components/accountOriginCapture/accountOriginCapture', () => ({
  AccountOriginCapture: () => null,
}));

function elementsOf(node: ReactNode): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (node === null || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as ReactElement<{ children?: ReactNode }>;
  return [element, ...elementsOf(element.props.children)];
}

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

describe('the site layout', () => {
  it("keeps the first visit's origin from every page of the site", () => {
    const tree = elementsOf(SiteLayout({ children: null }));

    expect(tree.filter((element) => element.type === AccountOriginCapture)).toHaveLength(1);
  });
});
