import type { Metadata } from 'next';

import { SitePage } from '@/components/sitePage/sitePage';
import { SITE_CONFIG } from '@/lib/constants';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

const { metaTitle: title, lede: description, h1a, h1b } = getSiteCopy();
const shareImage = {
  url: '/brand/share-pt.png',
  width: 1200,
  height: 630,
  alt: `${SITE_CONFIG.name}: ${h1a} ${h1b}`,
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title,
    description,
    images: [shareImage],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [shareImage],
  },
};

export default function Home() {
  return <SitePage />;
}
