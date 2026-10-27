import type { Database } from '@endzone/database/types';

import type { WatchedPlays } from './types';
import { watchedGameRows } from './watchedGameRows';
import { gameStateAfter, snapViews } from './watchedPlayViews';
import { revealWeekGames } from '../backgroundGameSimulation/revealWeekGames/revealWeekGames';
import { readWeekScoreboard } from '../backgroundGameSimulation/weekScoreboard';

export type RevealedPlays =
  | ({ kind: 'played' } & WatchedPlays)
  | { kind: 'stale'; currentSnap: number };

/**
 * Reveals the watched game's next snap, and the whole round up to the same clock, so the other
 * games move along with it. A snap that is not the next one reveals nothing: another tab or the
 * round screen moved the game on.
 */
export async function revealWatchedPlays(
  db: Database,
  gameId: string,
  snap: number
): Promise<RevealedPlays> {
  return db.transaction(async (tx) => {
    const { game, rows, shown, week } = await watchedGameRows(tx, gameId, true);
    const answer = async (
      to: number,
      views: Pick<WatchedPlays, 'play' | 'followUps'>,
      endedNow: boolean
    ) => ({
      kind: 'played' as const,
      ...views,
      ...gameStateAfter(rows, to, game.homeTeamId),
      week: await readWeekScoreboard(tx, week, gameId),
      nextSnap: to < rows.length ? to : null,
      endedNow,
    });
    if (shown === rows.length) return answer(shown, { play: null, followUps: [] }, false);
    if (snap !== shown) return { kind: 'stale', currentSnap: shown };

    let to = shown + 1;
    while (to < rows.length && rows[to]!.elapsedStart === rows[shown]!.elapsedStart) to++;
    await revealWeekGames(tx, week, rows[to - 1]!.elapsedStart + 1);
    return answer(to, snapViews(rows, shown, to, game.homeTeamId), rows[to - 1]!.isFinal);
  });
}
