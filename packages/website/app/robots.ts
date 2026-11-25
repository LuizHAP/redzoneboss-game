import type { MetadataRoute } from 'next';
import { connection } from 'next/server';

import { SITE_CONFIG } from '@/lib/constants';
import { isGameOpen } from '@/lib/gameAvailability';

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Without this the file is prerendered at build time and the flag is never read again.
  await connection();
  const open = await isGameOpen();
  return {
    rules: { userAgent: '*', allow: '/', disallow: open ? ['/api/'] : ['/play', '/api/'] },
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
