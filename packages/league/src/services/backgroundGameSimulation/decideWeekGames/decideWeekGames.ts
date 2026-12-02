import { games, type NewDecidedPlay } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, ne, not, or } from 'drizzle-orm';

import { loadSimulationCalibration } from '../../calibration/loadSimulationCalibration';
import { elapsedSeconds } from '../elapsedSeconds';
import { createSnapSink } from '../snapSink/snapSink';
import type { BackgroundGameWorker } from '../types';
import type { WeekGamePlayer } from './types';
import { loadWeekRosters } from '../weekRosters/weekRosters';

// A game with overtime runs a few hundred snaps; this only stops one that never ends.
const MAX_SNAPS = 2000;

/**
 * Plays each of the week's scheduled games but the live one to its end in memory, for the reveal
 * to show. Without a live game, every scheduled game of the week. A game of a skipped club (a
 * league's human) stays scheduled until that human plays it.
 */
export async function decideWeekGames(
  db: Database,
  live: Pick<BackgroundGameWorker, 'seasonId' | 'week'> & { gameId?: string },
  player: WeekGamePlayer,
  skipTeamIds: string[] = []
): Promise<NewDecidedPlay[]> {
  const others = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, live.seasonId),
        eq(games.week, live.week),
        eq(games.status, 'scheduled'),
        live.gameId === undefined ? undefined : ne(games.id, live.gameId),
        skipTeamIds.length === 0
          ? undefined
          : not(or(inArray(games.homeTeamId, skipTeamIds), inArray(games.awayTeamId, skipTeamIds))!)
      )
    );
  if (others.length === 0) return [];
  const rosters = await loadWeekRosters(db, live.seasonId);
  const { calibration } = await loadSimulationCalibration(db);
  const decided: NewDecidedPlay[] = [];
  for (const game of others) {
    decided.push(
      ...(await decideGame(await player.prepare(game, rosters, calibration), player.playSnap))
    );
  }
  return decided;
}

/** Every row a snap writes starts when the snap does and carries the game as the snap left it. */
export async function decideGame(
  worker: BackgroundGameWorker,
  playSnap: WeekGamePlayer['playSnap']
): Promise<NewDecidedPlay[]> {
  const decided: NewDecidedPlay[] = [];
  for (let snap = 0; snap < MAX_SNAPS && !worker.isCompleted; snap++) {
    const elapsedStart = elapsedSeconds(worker);
    const sink = createSnapSink(worker.gameId);
    worker.sink = sink;
    try {
      await playSnap(worker, snap);
    } finally {
      delete worker.sink;
    }
    const rows = sink.writes.flatMap((write) => (write.kind === 'play' ? [write.row] : []));
    rows.forEach((row, index) => {
      const isFinal = worker.isCompleted && index === rows.length - 1;
      decided.push({
        gameId: worker.gameId,
        ordinal: decided.length,
        elapsedStart,
        row,
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining: worker.timeRemaining,
        isFinal,
        ...(isFinal && worker.injuries !== undefined ? { injuries: worker.injuries } : {}),
        highlight: worker.lastHighlight ?? null,
        lastScoringTeam: worker.lastScoringTeam ?? null,
      });
    });
  }
  return decided;
}
