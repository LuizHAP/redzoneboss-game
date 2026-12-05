import type { MatchEngineOptions } from '@endzone/engine/matchEngine/matchEngine';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { automaticLevel } from '../teamAggressiveness/automaticLevel';

export function instantLevelResolver(
  home: SimulationTeamRoster,
  away: SimulationTeamRoster
): NonNullable<MatchEngineOptions['aggressiveness']> {
  return ({ team, ...situation }) =>
    automaticLevel({ roster: team === 'home' ? home : away, ...situation });
}
