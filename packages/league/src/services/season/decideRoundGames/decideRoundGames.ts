import type { Database } from '@endzone/database/types';

import { decideWeekGames } from '../../backgroundGameSimulation/decideWeekGames/decideWeekGames';
import { saveDecidedPlays } from '../../backgroundGameSimulation/decideWeekGames/saveDecidedPlays';
import type { WeekGamePlayer } from '../../backgroundGameSimulation/decideWeekGames/types';
import type { WeekOf } from '../../backgroundGameSimulation/revealWeekGames/types';

/**
 * Plays every scheduled game of the week to its end once, outside any transaction as the live
 * kickoff does, then saves the plays for the reveal. Answers how many games it decided.
 */
export async function decideRoundGames(
  db: Database,
  week: WeekOf,
  player: WeekGamePlayer,
  skipTeamIds: string[] = []
): Promise<number> {
  const decided = await decideWeekGames(db, week, player, skipTeamIds);
  if (decided.length === 0) return 0;
  return db.transaction(async (tx) => {
    await saveDecidedPlays(tx, decided);
    return new Set(decided.map((play) => play.gameId)).size;
  });
}
