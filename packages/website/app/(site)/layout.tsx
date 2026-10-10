import { GoogleTagManager, GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata } from 'next';
import { Barlow, Oswald } from 'next/font/google';
import { Suspense } from 'react';

import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';
import { StructuredData } from '@/components/structuredData/structuredData';
import { SITE_CONFIG } from '@/lib/constants';
import { isPresent } from '@/lib/isPresent';

// Title, description, Open Graph and Twitter follow the visitor's language: app/(site)/page.tsx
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

const barlow = Barlow({
  weight: ['400', '600'],
  subsets: ['latin'],
  variable: '--font-site-sans',
  display: 'swap',
});

const oswald = Oswald({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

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
      <PostHogProvider>
        <Suspense>
          <PostHogPageView />
        </Suspense>
        <div
          className={`site-shell ${barlow.variable} ${oswald.variable} min-h-screen bg-site-page font-site text-base leading-normal text-site-text [color-scheme:dark]`}
        >
          {children}
        </div>
      </PostHogProvider>
    </>
  );
}
