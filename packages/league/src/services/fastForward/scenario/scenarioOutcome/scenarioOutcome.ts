import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { FastForwardScenario, FastForwardStep } from '../../types';
import { roundName } from '../roundName';
import type { ScenarioOutcome } from './types';
import { isWildCardScenario } from '../scenarioNeed/scenarioNeed';
import type { ScenarioStanding } from '../scenarioStanding/types';

export function scenarioReached(
  scenario: FastForwardScenario,
  standing: ScenarioStanding,
  step: FastForwardStep
): boolean {
  if (scenario.kind === 'fired') return step.dismissal !== null;
  if (step.dismissal !== null) return false;
  const { position, seed, finish, teamGame } = standing;
  switch (scenario.kind) {
    case 'alive':
      return (
        position.stage === 'playoffs' &&
        roundOfWeek(position.totalWeeks, position.week) === scenario.round &&
        seed !== null &&
        finish === null &&
        teamGame?.status === 'scheduled'
      );
    case 'eliminated':
      return finish === scenario.round;
    case 'champion':
      return finish === 'champion';
  }
}

export function scenarioFailure(
  scenario: FastForwardScenario,
  standing: ScenarioStanding,
  step: FastForwardStep
): string | null {
  if (scenario.kind === 'fired') {
    return standing.position.stage === 'regular'
      ? null
      : 'a temporada regular terminou sem demissão';
  }
  if (step.dismissal !== null && step.closed.kind === 'week') {
    return `o técnico foi demitido na semana ${step.closed.week}`;
  }
  const { position, seed, finish } = standing;
  if (position.stage !== 'playoffs' && position.stage !== 'completed') return null;
  if (seed === null) return 'o time não se classificou para os playoffs';
  if (isWildCardScenario(scenario) && seed === 1) {
    return 'o time terminou com a 1ª posição, que folga no Wild Card';
  }
  const expected = scenario.kind === 'eliminated' ? scenario.round : null;
  if (finish !== null && finish !== 'champion' && finish !== expected) {
    return `o time foi eliminado na rodada ${roundName(finish)}`;
  }
  return null;
}

export function scenarioOutcome(
  scenario: FastForwardScenario,
  standing: ScenarioStanding,
  step: FastForwardStep
): ScenarioOutcome {
  if (scenarioReached(scenario, standing, step)) return { kind: 'reached' };
  const reason = scenarioFailure(scenario, standing, step);
  return reason === null ? { kind: 'continue' } : { kind: 'failed', reason };
}
