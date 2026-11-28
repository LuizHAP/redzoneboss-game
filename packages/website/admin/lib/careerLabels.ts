import type {
  CareerPosition,
  FastForwardTarget,
  TeamWeek,
} from '@endzone/league/services/fastForward/types';

import { scenarioLabel } from './scenarioLabels';

export function positionLabel(position: CareerPosition): string {
  if (position.stage === 'completed') return `${position.year} · temporada encerrada`;
  if (position.stage === 'playoffs') return `${position.year} · playoffs, semana ${position.week}`;
  return `${position.year} · semana ${position.week}`;
}

export function targetLabel(target: FastForwardTarget): string {
  switch (target.kind) {
    case 'week':
      return `Até fechar a semana ${target.week}`;
    case 'regularSeasonEnd':
      return 'Fim da temporada regular';
    case 'superBowl':
      return 'Fim do Super Bowl';
    case 'nextSeason':
      return 'Início da próxima temporada';
    case 'scenario':
      return `Cenário: ${scenarioLabel(target.scenario)}`;
  }
}

export function teamWeekLabel(team: TeamWeek, teamNames: Record<string, string>): string {
  if (team.kind === 'bye') return 'Bye';
  if (team.kind === 'out') return 'Fora dos playoffs';
  const result =
    team.teamScore > team.opponentScore ? 'V' : team.teamScore < team.opponentScore ? 'D' : 'E';
  const opponent = teamNames[team.opponentId] ?? team.opponentId;
  return `${result} ${team.teamScore}–${team.opponentScore} contra ${opponent}`;
}
