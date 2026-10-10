import { cache } from 'react';

import { getSiteLanguage } from '@/lib/i18nContext';

// Reading cookies and headers makes the route dynamic with cacheComponents enabled
export const getCachedSiteLanguage = cache(getSiteLanguage);
