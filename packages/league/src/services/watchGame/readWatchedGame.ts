import { plays } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

import { watchedGameRows } from './watchedGameRows';
import { gameStateAfter } from './watchedPlayViews';
import type { LiveGameRead } from '../backgroundGameSimulation/types';
import { readWeekScoreboard } from '../backgroundGameSimulation/weekScoreboard';

/** A watched game as a reopened live game page reads it; its next snap is its next decided play. */
export async function readWatchedGame(db: Database, gameId: string): Promise<LiveGameRead> {
  const { game, rows, shown, week } = await watchedGameRows(db, gameId, false);
  const gamePlays = await db
    .select()
    .from(plays)
    .where(eq(plays.gameId, gameId))
    .orderBy(asc(plays.sequence));
  return {
    ...gameStateAfter(rows, shown, game.homeTeamId),
    plays: gamePlays,
    week: await readWeekScoreboard(db, week, gameId),
    nextSnap: shown,
    injuries: [],
  };
}
