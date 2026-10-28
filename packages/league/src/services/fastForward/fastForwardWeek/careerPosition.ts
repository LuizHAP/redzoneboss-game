import { careers } from '@endzone/database/schema/careers';
import { games, type Game } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, or } from 'drizzle-orm';

import { NotFoundError } from '../../../errors/apiError';
import type { CareerPosition } from '../types';

// A career stands in its latest season.
export async function careerPosition(
  db: Database,
  careerId: string
): Promise<CareerPosition & { teamId: string }> {
  const [row] = await db
    .select({
      teamId: careers.teamId,
      seasonId: seasons.id,
      year: seasons.year,
      week: seasons.currentWeek,
      totalWeeks: seasons.totalWeeks,
      stage: seasons.status,
    })
    .from(careers)
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(eq(careers.id, careerId))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (row === undefined) throw NotFoundError('Career not found');
  return { ...row, week: row.week ?? 1 };
}

export async function teamGameOfWeek(
  db: Database,
  seasonId: string,
  teamId: string,
  week: number
): Promise<Game | undefined> {
  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .limit(1);
  return game;
}
