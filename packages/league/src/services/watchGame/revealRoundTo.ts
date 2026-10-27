import { seasons } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { roundClock } from './roundClock';
import { roundState } from './roundState';
import type { RevealedRound } from './types';
import { revealWeekGames } from '../backgroundGameSimulation/revealWeekGames/revealWeekGames';
import type { WeekOf } from '../backgroundGameSimulation/revealWeekGames/types';

/**
 * Reveals every game of the round up to one clock, and answers the round with the scores this call
 * revealed. A clock at or behind the round reveals nothing: a second tab or a retry only reads it.
 */
export async function revealRoundTo(
  db: Database,
  week: WeekOf,
  until: number
): Promise<RevealedRound> {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: seasons.id })
      .from(seasons)
      .where(eq(seasons.id, week.seasonId))
      .for('update');
    const { revealedUntil, endsAt } = await roundClock(tx, week);
    const target = Math.min(until, endsAt);
    if (target > revealedUntil) await revealWeekGames(tx, week, target);
    const round = await roundState(tx, week, revealedUntil);
    return { round, endedNow: round.complete && revealedUntil < endsAt };
  });
}
