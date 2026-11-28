import { PLAYOFF_ROUNDS, playoffWeekOf, roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { FastForwardScenario } from '../../types';
import { roundName } from '../roundName';
import type { ScenarioRefusal } from './types';
import { isWildCardScenario } from '../scenarioNeed/scenarioNeed';
import type { ScenarioStanding } from '../scenarioStanding/types';

const unreachable = (reason: string): ScenarioRefusal => ({ kind: 'unreachable', reason });

function refusePlayoffs(
  scenario: Exclude<FastForwardScenario, { kind: 'fired' }>,
  standing: ScenarioStanding
): ScenarioRefusal | null {
  const { position, seed, finish, teamGame } = standing;
  const { year, totalWeeks } = position;
  if (finish !== null && finish !== 'champion') {
    const week = playoffWeekOf(totalWeeks, finish);
    return unreachable(
      `o time foi eliminado nos playoffs de ${year} (${roundName(finish)}, semana ${week})`
    );
  }
  if (position.stage !== 'playoffs' && position.stage !== 'completed') return null;
  if (seed === null) return unreachable(`o time ficou fora dos playoffs de ${year}`);
  if (position.stage === 'completed') {
    return unreachable(
      `a temporada ${year} terminou; avance antes até o início da próxima temporada`
    );
  }
  if (isWildCardScenario(scenario) && seed === 1) {
    return unreachable('o time é o 1º colocado e folga no Wild Card');
  }
  if (scenario.kind === 'champion') return null;
  const current = roundOfWeek(totalWeeks, position.week);
  if (current === null) return null;
  const target = PLAYOFF_ROUNDS.indexOf(scenario.round);
  const at = PLAYOFF_ROUNDS.indexOf(current);
  if (target < at || (target === at && teamGame?.status === 'completed')) {
    return unreachable(`a rodada ${roundName(scenario.round)} já foi jogada`);
  }
  if (scenario.kind === 'alive' && target === at && teamGame?.status === 'scheduled') {
    const round = roundName(scenario.round);
    return {
      kind: 'reached',
      message: `Cenário já alcançado: o time está vivo na rodada ${round}, com o jogo por jogar.`,
    };
  }
  return null;
}

export function scenarioRefusal(
  scenario: FastForwardScenario,
  standing: ScenarioStanding
): ScenarioRefusal | null {
  if (standing.openDismissal) {
    return unreachable('o técnico está demitido e ainda não aceitou uma oferta');
  }
  if (scenario.kind === 'fired') {
    const over = standing.position.stage === 'playoffs' || standing.position.stage === 'completed';
    return over
      ? unreachable(`a temporada regular de ${standing.position.year} já terminou`)
      : null;
  }
  return refusePlayoffs(scenario, standing);
}
