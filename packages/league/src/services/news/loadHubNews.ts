import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { HubNewsItem } from '@endzone/shared/types/news';

import { toHubNewsItem } from './toHubNewsItem';
import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import { selectTopNewsRows, selectWeekHighlightRows } from '../../repositories/news/newsRows';

export const HUB_NEWS_COUNT = 5;

async function teamSummaries(db: Database): Promise<Map<string, HubTeamSummary>> {
  const rows = await db.select().from(teams);
  return new Map(rows.map((row) => [row.id, toHubTeamSummary(row)]));
}

export async function loadHubNews(
  db: Database,
  seasonId: string,
  throughWeek: number,
  careerTeamId: string
): Promise<HubNewsItem[]> {
  const rows = await selectTopNewsRows(db, seasonId, throughWeek, HUB_NEWS_COUNT);
  if (rows.length === 0) return [];
  const byId = await teamSummaries(db);
  return rows.map((row) => toHubNewsItem(row, byId, careerTeamId));
}

export async function loadWeekHighlights(
  db: Database,
  seasonId: string,
  week: number,
  careerTeamId: string
): Promise<HubNewsItem[]> {
  const rows = await selectWeekHighlightRows(db, seasonId, week);
  if (rows.length === 0) return [];
  const byId = await teamSummaries(db);
  return rows.map((row) => toHubNewsItem(row, byId, careerTeamId));
}
