import 'server-only';

import { loadNewsPage } from '@endzone/league/services/news/loadNewsPage';
import type { NewsPage, NewsType } from '@endzone/shared/types/news';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

interface NewsOptions {
  type: NewsType | null;
  page: number;
}

// "Show more" asks for the next page and the screen shows every page up to it; a page past the end
// comes back as the last one, so the earlier pages are read up to the page the league answered.
export async function getNewsPage(
  player: TeamPlayer,
  { type, page }: NewsOptions
): Promise<NewsPage | null> {
  const db = getDatabase();
  const latest = await loadNewsPage(db, player.teamId, { type, page }, player.career.seasonId);
  if (latest === null) return null;
  const earlier = await Promise.all(
    Array.from({ length: latest.page - 1 }, (_, index) =>
      loadNewsPage(db, player.teamId, { type, page: index + 1 }, player.career.seasonId)
    )
  );
  const items = [...earlier.flatMap((loaded) => loaded?.items ?? []), ...latest.items];
  return { ...latest, items };
}
