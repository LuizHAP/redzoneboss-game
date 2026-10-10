import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteContent } from '@/components/sitePage/siteContent';
import { SiteSkeleton } from '@/components/skeletons/siteSkeleton';
import { SITE_CONFIG } from '@/lib/constants';
import { getCachedSiteLanguage } from '@/lib/getCachedSiteLanguage';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

const OPEN_GRAPH_LOCALE = { 'pt-BR': 'pt_BR', 'en-US': 'en_US' } as const;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getCachedSiteLanguage();
  const title = getSiteCopy(lang).metaTitle;
  const description = SITE_CONFIG.description[lang];

  return {
    title,
    description,
    openGraph: {
      type: 'website',
      locale: OPEN_GRAPH_LOCALE[lang],
      alternateLocale: OPEN_GRAPH_LOCALE[lang === 'pt-BR' ? 'en-US' : 'pt-BR'],
      url: SITE_CONFIG.url,
      siteName: SITE_CONFIG.name,
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default function Home() {
  return (
    <Suspense fallback={<SiteSkeleton />}>
      <SiteContent />
    </Suspense>
  );
}
