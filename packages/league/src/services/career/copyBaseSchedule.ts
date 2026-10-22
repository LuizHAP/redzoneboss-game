import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { count, eq, sql } from 'drizzle-orm';

import type { BaseSeason } from './types';

// The wild card round's week; the Express may have scheduled playoffs into the base season.
const FIRST_PLAYOFF_WEEK = 18;

// The base season's regular-season matchups, dates and stadiums, never its results.
export async function copyBaseSchedule(
  db: Database,
  base: BaseSeason,
  seasonId: string
): Promise<number> {
  await db.execute(sql`
    insert into games (id, home_team_id, away_team_id, stadium_id, season_id, scheduled_date, week)
    select gen_random_uuid()::text, home_team_id, away_team_id, stadium_id, ${seasonId},
      scheduled_date, week
    from games
    where season_id = ${base.id} and week < ${FIRST_PLAYOFF_WEEK}
  `);
  const [copied] = await db
    .select({ games: count() })
    .from(games)
    .where(eq(games.seasonId, seasonId));
  return copied?.games ?? 0;
}
