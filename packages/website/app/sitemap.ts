import type { MetadataRoute } from 'next';

import { SITE_CONFIG } from '@/lib/constants';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/partners', '/supporters', '/privacy', '/ranking'].map((path) => ({
    url: `${SITE_CONFIG.url}${path}`,
  }));
}
