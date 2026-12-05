import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { scoreClockShift } from './scoreClockShift';
import { startingLevel } from './startingLevel';
import type { AggressivenessLevel } from './types';

interface AutomaticLevelInput {
  roster: SimulationTeamRoster | undefined;
  scoreDiff: number;
  quarter: number;
  timeRemaining: number;
}

const LEVELS: AggressivenessLevel[] = ['conservative', 'balanced', 'aggressive'];

export function automaticLevel({ roster, ...situation }: AutomaticLevelInput): AggressivenessLevel {
  const index = startingLevel(roster) + scoreClockShift(situation);
  return LEVELS[Math.min(2, Math.max(0, index))] as AggressivenessLevel;
}
