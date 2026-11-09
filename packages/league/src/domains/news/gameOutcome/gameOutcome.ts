import type { NewsGame } from '../types';

export interface GameOutcome {
  winnerId: string;
  loserId: string;
  winnerScore: number;
  loserScore: number;
  margin: number;
}

export function gameOutcome(game: NewsGame): GameOutcome | null {
  if (game.homeScore === game.awayScore) return null;
  const homeWon = game.homeScore > game.awayScore;
  return {
    winnerId: homeWon ? game.homeTeamId : game.awayTeamId,
    loserId: homeWon ? game.awayTeamId : game.homeTeamId,
    winnerScore: Math.max(game.homeScore, game.awayScore),
    loserScore: Math.min(game.homeScore, game.awayScore),
    margin: Math.abs(game.homeScore - game.awayScore),
  };
}
