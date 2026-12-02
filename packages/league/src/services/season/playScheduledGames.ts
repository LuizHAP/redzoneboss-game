import type { Database } from '@endzone/database/types';

import { careerGameScheduled } from './careerGameScheduled';
import { decideRoundGames } from './decideRoundGames/decideRoundGames';
import { ConflictError } from '../../errors/apiError';
import type { WeekGamePlayer } from '../backgroundGameSimulation/decideWeekGames/types';

// A game is played once, by the same seeded player whichever way the round is finished.
export async function playScheduledGames(
  db: Database,
  input: {
    seasonId: string;
    careerId: string | null;
    week: number;
    league: boolean;
    weekPlayer: WeekGamePlayer;
  }
): Promise<void> {
  // The player's own playoff game is theirs to play, never decided in the background.
  if (
    !input.league &&
    input.careerId !== null &&
    (await careerGameScheduled(db, input.careerId, input.seasonId, input.week))
  ) {
    throw ConflictError(`Your team has not played its game of week ${input.week} yet.`);
  }
  await decideRoundGames(db, { seasonId: input.seasonId, week: input.week }, input.weekPlayer);
}
