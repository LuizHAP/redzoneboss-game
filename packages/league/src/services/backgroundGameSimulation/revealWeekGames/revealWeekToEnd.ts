import { games, liveGames, seasons } from '@endzone/database/schema/schema';
import { and, eq } from 'drizzle-orm';

import { revealWeekGames } from './revealWeekGames';
import type { WeekOf } from './types';
import type { Transaction } from '../../../repositories/game/iGameRepository';

/**
 * Ends the week's decided games before the week advances. While the player's game of that week
 * is still being played they keep following its clock, and the advance is refused anyway.
 */
export async function revealWeekToEnd(tx: Transaction, week: WeekOf): Promise<void> {
  const [live] = await tx
    .select({ id: games.id })
    .from(games)
    .innerJoin(liveGames, eq(liveGames.gameId, games.id))
    .where(
      and(
        eq(games.seasonId, week.seasonId),
        eq(games.week, week.week),
        eq(games.status, 'in_progress')
      )
    )
    .limit(1);
  if (live !== undefined) return;
  // A watch revealing the same week waits for this, and then finds its plays already copied.
  await tx
    .select({ id: seasons.id })
    .from(seasons)
    .where(eq(seasons.id, week.seasonId))
    .for('update');
  await revealWeekGames(tx, week, Infinity);
}
