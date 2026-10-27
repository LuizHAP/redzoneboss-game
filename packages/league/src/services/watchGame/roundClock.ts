import { decidedPlays, games } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq, max, sql } from 'drizzle-orm';

import type { WeekOf } from '../backgroundGameSimulation/revealWeekGames/types';

export interface RoundClock {
  revealedUntil: number;
  endsAt: number;
}

/** How far the round is revealed and where it ends, in game-clock seconds; 0 before deciding. */
export async function roundClock(db: Database, week: WeekOf): Promise<RoundClock> {
  const [row] = await db
    .select({
      revealed: max(
        sql<number>`case when ${decidedPlays.revealed} then ${decidedPlays.elapsedStart} end`
      ),
      last: max(decidedPlays.elapsedStart),
    })
    .from(decidedPlays)
    .innerJoin(games, eq(games.id, decidedPlays.gameId))
    .where(and(eq(games.seasonId, week.seasonId), eq(games.week, week.week)));
  const revealed = row?.revealed ?? null;
  const last = row?.last ?? null;
  return {
    revealedUntil: revealed === null ? 0 : Number(revealed) + 1,
    endsAt: last === null ? 0 : Number(last) + 1,
  };
}
