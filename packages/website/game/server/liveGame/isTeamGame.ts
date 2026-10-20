import type { Game } from '@endzone/database/schema/games';

export function isTeamGame(game: Pick<Game, 'homeTeamId' | 'awayTeamId'>, teamId: string | null) {
  return teamId !== null && (game.homeTeamId === teamId || game.awayTeamId === teamId);
}
