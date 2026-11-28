import type { PlayoffRound } from '@endzone/shared/types/season';

import type { FastForwardScenario } from '../types';

export type ScenarioKey =
  | `alive_${PlayoffRound}`
  | `eliminated_${PlayoffRound}`
  | 'champion'
  | 'fired';

export function scenarioKey(scenario: FastForwardScenario): ScenarioKey {
  if (scenario.kind === 'alive' || scenario.kind === 'eliminated') {
    return `${scenario.kind}_${scenario.round}`;
  }
  return scenario.kind;
}
