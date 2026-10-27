import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, or } from 'drizzle-orm';

export async function careerGameScheduled(
  db: Database,
  careerId: string,
  seasonId: string,
  week: number
): Promise<boolean> {
  const [own] = await db
    .select({ id: games.id })
    .from(games)
    .innerJoin(careers, eq(careers.id, careerId))
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        eq(games.status, 'scheduled'),
        or(eq(games.homeTeamId, careers.teamId), eq(games.awayTeamId, careers.teamId))
      )
    )
    .limit(1);
  return own !== undefined;
}
