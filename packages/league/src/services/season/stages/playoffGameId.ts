import type { PlayoffRound } from '@endzone/shared/types/season';
import { v5 as uuidv5 } from 'uuid';

import type { Pairing } from '../../../domains/playoffs/types';

const PLAYOFF_GAMES = 'f2b7c1e4-5d3a-4c8e-9a61-0b4d7e2f9c35';

// Every snap of a game is seeded by its id, so a round scheduled again from the same results plays
// the same games.
export function playoffGameId(
  seasonId: string,
  round: PlayoffRound,
  { homeTeamId, awayTeamId }: Pairing
): string {
  return uuidv5(`${seasonId}:${round}:${homeTeamId}:${awayTeamId}`, PLAYOFF_GAMES);
}
