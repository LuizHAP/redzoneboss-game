import { games } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq, ne } from 'drizzle-orm';

import { ConflictError } from '../../errors/apiError';

async function countWeekGames(db: Database, seasonId: string, week: number, unfinished: boolean) {
  const rows = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        unfinished ? ne(games.status, 'completed') : eq(games.status, 'in_progress')
      )
    );
  return rows.length;
}

export async function assertWeekGamesFinished(
  db: Database,
  seasonId: string,
  week: number,
  callerNamedTheWeek: boolean
): Promise<void> {
  if (callerNamedTheWeek) {
    const unfinished = await countWeekGames(db, seasonId, week, true);
    if (unfinished > 0) {
      throw ConflictError(
        `Cannot advance past week ${week}: ${unfinished} game(s) of that week are not completed.`
      );
    }
  }

  // [GR-WEEK-1] You cannot advance to the next week while any game of the
  // current week is still being simulated. The user's live game and the
  // background sims must all FINISH first — if a background game will end a few
  // seconds later, advancing is blocked (409) rather than force-completing it at
  // a mid-game score. The client should retry once the games report completed.
  const inProgress = await countWeekGames(db, seasonId, week, false);
  if (inProgress > 0) {
    throw ConflictError(
      `Cannot advance to the next week: ${inProgress} game(s) in week ${week} are still in progress. Wait for all games to finish.`
    );
  }
}
