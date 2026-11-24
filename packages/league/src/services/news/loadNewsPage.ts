import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { NewsPage, NewsType } from '@endzone/shared/types/news';
import { eq } from 'drizzle-orm';

import { listLeagueNews } from './listLeagueNews';
import { toHubNewsItem } from './toHubNewsItem';
import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import { loadPlayerNames } from '../../repositories/news/loadNewsNames';
import { resolveCurrentSeasonId } from '../season/resolveCurrentSeasonId';

export const NEWS_PAGE_SIZE = 20;

export async function loadNewsPage(
  db: Database,
  teamId: string,
  options: { type: NewsType | null; page: number },
  careerSeasonId?: string
): Promise<NewsPage | null> {
  const seasonId = await resolveCurrentSeasonId(db, careerSeasonId);
  if (seasonId === null) return null;
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season) return null;

  // The stored week is the one to play; its news does not exist yet.
  const throughWeek = (season.currentWeek ?? 1) - 1;
  const page = Math.max(1, Math.floor(options.page));
  const { items, hasMore } = await listLeagueNews(db, {
    seasonId,
    throughWeek,
    type: options.type ?? undefined,
    page,
    pageSize: NEWS_PAGE_SIZE,
  });
  const [rows, playerNames] = await Promise.all([
    db.select().from(teams),
    loadPlayerNames(db, [...new Set(items.flatMap((row) => row.playerIds as string[]))]),
  ]);
  const byId = new Map<string, HubTeamSummary>(rows.map((row) => [row.id, toHubTeamSummary(row)]));
  return {
    items: items.map((row) => toHubNewsItem(row, byId, teamId, playerNames)),
    page,
    hasMore,
    type: options.type,
  };
}
