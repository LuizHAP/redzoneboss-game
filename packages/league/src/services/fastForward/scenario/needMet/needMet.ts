import type { Database } from '@endzone/database/types';

import { projectedSeed } from './projectedSeed';
import type { FinalScore } from '../../../backgroundGameSimulation/steer/types';
import type { ScenarioNeed } from '../scenarioNeed/types';

const WILD_CARD_SEEDS = { first: 2, last: 7 };

// A tie meets neither a win nor a loss.
export async function needMet(
  tx: Database,
  need: ScenarioNeed,
  score: FinalScore,
  game: { seasonId: string; homeTeamId: string },
  teamId: string
): Promise<boolean> {
  const home = game.homeTeamId === teamId;
  const own = home ? score.home : score.away;
  const other = home ? score.away : score.home;
  if (need === 'win') return own > other;
  if (need === 'loss') return own < other;
  const seed = await projectedSeed(tx, game.seasonId, teamId);
  return seed !== null && seed >= WILD_CARD_SEEDS.first && seed <= WILD_CARD_SEEDS.last;
}
