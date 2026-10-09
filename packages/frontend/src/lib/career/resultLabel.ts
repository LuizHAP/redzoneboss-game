import type { HubGame } from '@endzone/shared/types/hub';

import { matchupSides } from './matchupSides';

export type GameOutcome = 'W' | 'L' | 'T';

export interface GameResult {
  outcome: GameOutcome;
  score: string;
  opponent: string;
}

export function gameResult(game: HubGame, teamId: string): GameResult {
  const { own, opponent, isHome } = matchupSides(game, teamId);
  const outcome: GameOutcome =
    own.score > opponent.score ? 'W' : own.score < opponent.score ? 'L' : 'T';
  return {
    outcome,
    score: `${own.score}-${opponent.score}`,
    opponent: `${isHome ? 'vs' : '@'} ${opponent.team.abbreviation}`,
  };
}

export function resultLabel(game: HubGame, teamId: string): string {
  const { outcome, score, opponent } = gameResult(game, teamId);
  return `${outcome} ${score} ${opponent}`;
}
