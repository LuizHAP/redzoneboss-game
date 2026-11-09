import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import type { NewsGame } from '../../domains/news/types';

export async function loadWeekGames(
  db: Database,
  seasonId: string,
  week: number
): Promise<NewsGame[]> {
  const rows = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week), eq(games.status, 'completed')));
  return rows.map((row) => ({
    id: row.id,
    homeTeamId: row.homeTeamId,
    awayTeamId: row.awayTeamId,
    homeScore: row.homeScore,
    awayScore: row.awayScore,
    overtime: row.quarter > 4,
  }));
}
