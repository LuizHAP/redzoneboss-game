import { roundName } from '@endzone/league/services/fastForward/scenario/roundName';
import type { FastForwardScenario } from '@endzone/league/services/fastForward/types';
import type { PlayoffRound } from '@endzone/shared/types/season';

export function roundLabel(round: PlayoffRound): string {
  return roundName(round);
}

export function scenarioLabel(scenario: FastForwardScenario): string {
  switch (scenario.kind) {
    case 'alive':
      return `vivo na rodada ${roundLabel(scenario.round)}`;
    case 'eliminated':
      return `eliminado na rodada ${roundLabel(scenario.round)}`;
    case 'champion':
      return 'campeão';
    case 'fired':
      return 'técnico demitido';
  }
}

export function scenarioStopLine(scenario: FastForwardScenario): string {
  switch (scenario.kind) {
    case 'alive':
      return `Vai parar antes do jogo do time na rodada ${roundLabel(scenario.round)}.`;
    case 'eliminated':
      return `Vai parar logo depois da rodada ${roundLabel(scenario.round)}.`;
    case 'champion':
      return 'Vai parar no fim do Super Bowl, com o título.';
    case 'fired':
      return 'Vai parar na semana da demissão.';
  }
}

function steeredSentence(steeredGames: number): string {
  if (steeredGames === 0) return 'Nenhum jogo do time precisou ter o resultado escolhido.';
  if (steeredGames === 1) return '1 jogo do time teve o resultado escolhido.';
  return `${steeredGames} jogos do time tiveram o resultado escolhido.`;
}

export function scenarioReachedMessage(
  scenario: FastForwardScenario,
  steeredGames: number
): string {
  return `Cenário alcançado: ${scenarioLabel(scenario)}. ${steeredSentence(steeredGames)}`;
}
