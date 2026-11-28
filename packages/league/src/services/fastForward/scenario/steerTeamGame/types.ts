import type { Database } from '@endzone/database/types';

import type { FinalScore } from '../../../backgroundGameSimulation/steer/types';

export interface AttemptLimits {
  perCall: number;
  perGame: number;
  budgetMs: number;
}

export type MeetsNeed = (tx: Database, score: FinalScore) => Promise<boolean>;

/** `attempts` counts the attempts this call made; `tried` the game's attempts in all */
export type SteerResult =
  | { kind: 'kept'; variation: number; steered: boolean; attempts: number }
  | { kind: 'pending'; tried: number; attempts: number }
  | { kind: 'exhausted'; tried: number; attempts: number };
