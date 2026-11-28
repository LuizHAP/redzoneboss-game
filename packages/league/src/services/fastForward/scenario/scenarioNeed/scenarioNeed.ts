import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { ScenarioNeed } from './types';
import type { FastForwardScenario } from '../../types';
import type { ScenarioStanding } from '../scenarioStanding/types';

export function isWildCardScenario(scenario: FastForwardScenario): boolean {
  return (
    scenario.kind !== 'champion' && scenario.kind !== 'fired' && scenario.round === 'wild_card'
  );
}

// A Wild Card scenario keeps level with the conference's leader, never losing twice in a row so the
// losing-streak rule stays away, and judges its last game against the real seeding.
export function scenarioNeed(
  scenario: FastForwardScenario,
  standing: ScenarioStanding
): ScenarioNeed {
  if (scenario.kind === 'fired') return 'loss';
  const { position } = standing;
  if (position.stage === 'playoffs') {
    const round = roundOfWeek(position.totalWeeks, position.week);
    return scenario.kind === 'eliminated' && scenario.round === round ? 'loss' : 'win';
  }
  if (!isWildCardScenario(scenario)) return 'win';
  if (standing.lastConferenceWeek) return 'wildCardSeed';
  if (standing.lostLastGame) return 'win';
  return standing.winPoints >= standing.bestOtherWinPoints ? 'loss' : 'win';
}
