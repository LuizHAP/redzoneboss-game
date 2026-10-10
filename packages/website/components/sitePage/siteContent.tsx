import { SitePage } from './sitePage';

import { readGameButtonState } from '@/components/gameButton/readGameButtonState';
import { getCachedSiteLanguage } from '@/lib/getCachedSiteLanguage';

export async function SiteContent() {
  // The language first: the flag's cache reads the clock, which cacheComponents only allows after
  // the request's cookies and headers.
  const lang = await getCachedSiteLanguage();
  const game = await readGameButtonState();
  return <SitePage lang={lang} game={game} />;
}
