import type { NewPlay } from '@endzone/database/schema/schema';
import { decidedPlays, games } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, gte, sql } from 'drizzle-orm';

import { scoringPlayOf } from './scoringPlay';
import type { WatchedScore } from './types';
import type { WeekOf } from '../backgroundGameSimulation/revealWeekGames/types';

/** The round's revealed scores from `since` on, in clock order; extra points ride on their touchdown. */
export async function roundScoring(
  db: Database,
  week: WeekOf,
  since: number
): Promise<WatchedScore[]> {
  const rows = await db
    .select({
      gameId: decidedPlays.gameId,
      row: decidedPlays.row,
      homeTeamId: games.homeTeamId,
    })
    .from(decidedPlays)
    .innerJoin(games, eq(games.id, decidedPlays.gameId))
    .where(
      and(
        eq(games.seasonId, week.seasonId),
        eq(games.week, week.week),
        eq(decidedPlays.revealed, true),
        gte(decidedPlays.elapsedStart, since),
        sql`(${decidedPlays.row}->>'isScoring')::boolean`
      )
    )
    .orderBy(asc(decidedPlays.elapsedStart), asc(decidedPlays.gameId), asc(decidedPlays.ordinal));
  return rows.flatMap(({ gameId, row, homeTeamId }) => {
    const play = row as NewPlay;
    const scored = scoringPlayOf(play);
    if (scored === null || scored.kind === 'extra_point') return [];
    const offense = play.teamId === homeTeamId ? 'home' : 'away';
    const defense = offense === 'home' ? 'away' : 'home';
    return {
      gameId,
      team: scored.byDefense ? defense : offense,
      kind: scored.kind,
      quarter: play.quarter,
      time: play.time,
      description: play.description,
    };
  });
}
