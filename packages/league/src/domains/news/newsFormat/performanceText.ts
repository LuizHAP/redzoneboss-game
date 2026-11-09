import { gameOutcome } from '../gameOutcome/gameOutcome';
import type { NewsGame, NewsTeam, PerformanceStat } from '../types';
import { teamFullName } from './newsFormat';

export function statPhrase(stat: PerformanceStat, value: number): string {
  switch (stat) {
    case 'passingYards':
      return `${value} passing yards`;
    case 'rushingYards':
      return `${value} rushing yards`;
    case 'receivingYards':
      return `${value} receiving yards`;
    case 'touchdowns':
      return `${value} touchdowns`;
  }
}

export function statHeadline(name: string, stat: PerformanceStat, value: number): string {
  switch (stat) {
    case 'passingYards':
      return `${name} throws for ${value} yards`;
    case 'rushingYards':
      return `${name} rushes for ${value} yards`;
    case 'receivingYards':
      return `${name} catches for ${value} yards`;
    case 'touchdowns':
      return `${name} scores ${value} touchdowns`;
  }
}

export function gameClause(
  game: NewsGame,
  teamId: string,
  teams: Map<string, NewsTeam>
): string | null {
  const outcome = gameOutcome(game);
  const opponentId = game.homeTeamId === teamId ? game.awayTeamId : game.homeTeamId;
  const opponent = teamFullName(teams, opponentId);
  if (opponent === null) return null;
  if (!outcome) return `in a ${game.homeScore}-${game.awayScore} tie with ${opponent}`;
  const score = `${outcome.winnerScore}-${outcome.loserScore}`;
  return outcome.winnerId === teamId
    ? `in a ${score} win over ${opponent}`
    : `in a ${score} loss to ${opponent}`;
}
