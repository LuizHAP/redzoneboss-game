import { GoogleTagManager, GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CampaignCapture } from '@/components/campaignCapture/campaignCapture';
import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';
import { SiteShell } from '@/components/siteShell/siteShell';
import { StructuredData } from '@/components/structuredData/structuredData';
import { SITE_CONFIG } from '@/lib/constants';
import { isPresent } from '@/lib/isPresent';

// Title, description, Open Graph and Twitter: app/(site)/page.tsx
export const metadata: Metadata = {
  keywords: [
    'redzone boss',
    'american football',
    'football simulation',
    'gridiron strategy',
    'football manager',
    'NFL simulation',
    'football game',
  ],
  authors: [{ name: SITE_CONFIG.name }],
  creator: SITE_CONFIG.name,
  publisher: SITE_CONFIG.name,
  formatDetection: {
    email: true,
    telephone: false,
  },
  other: {
    'contact:email': SITE_CONFIG.email,
  },
  verification: {
    google: '5uw1hL7d3BfsjE7ev_iSDfVbv9k9ZxHiB8NZynsWY14',
  },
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
};

const IS_PRODUCTION =
  process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' ||
  (process.env.NODE_ENV === 'production' && !isPresent(process.env.NEXT_PUBLIC_VERCEL_ENV));
const GTMID = process.env.NEXT_PUBLIC_GTM_ID;
const GA_TRACKINGID = process.env.NEXT_PUBLIC_GA_TRACKINGID;

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {IS_PRODUCTION && isPresent(GA_TRACKINGID) && <GoogleAnalytics gaId={GA_TRACKINGID} />}
      {IS_PRODUCTION && isPresent(GTMID) && <GoogleTagManager gtmId={GTMID} />}
      {IS_PRODUCTION && isPresent(GTMID) && (
        <noscript>
          <iframe
            title="Google Tag Manager"
            src={`https://www.googletagmanager.com/ns.html?id=${GTMID}`}
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
      )}
      <StructuredData />
      <CampaignCapture />
      <PostHogProvider>
        <Suspense>
          <PostHogPageView />
        </Suspense>
        <SiteShell>{children}</SiteShell>
      </PostHogProvider>
    </>
  );
}
