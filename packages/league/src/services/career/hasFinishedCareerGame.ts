import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, or, sql } from 'drizzle-orm';

// Every career counts, ended ones too, and a team the coach left still counts through its goal row.
export async function hasFinishedCareerGame(db: Database, userId: string): Promise<boolean> {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .innerJoin(seasons, eq(seasons.id, games.seasonId))
    .innerJoin(careers, eq(careers.id, seasons.careerId))
    .where(
      and(
        eq(careers.userId, userId),
        eq(games.status, 'completed'),
        or(
          eq(careers.teamId, games.homeTeamId),
          eq(careers.teamId, games.awayTeamId),
          sql`exists (select 1 from career_season_goals q where q.career_id = ${careers.id} and q.season_id = ${seasons.id} and q.team_id in (${games.homeTeamId}, ${games.awayTeamId}))`
        )
      )
    )
    .limit(1);
  return game !== undefined;
}
