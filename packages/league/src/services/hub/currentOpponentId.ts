import type { HubGameRow } from '../../domains/hub/toHubGame/types';
import { displayedWeek } from '../../domains/season/displayedWeek/displayedWeek';

// The team's opponent in the week the Central shows, whose lineup the matchup compares.
export function currentOpponentId(
  seasonGames: HubGameRow[],
  season: Parameters<typeof displayedWeek>[1],
  teamId: string
): string | null {
  const week = displayedWeek(seasonGames, season);
  const game = seasonGames.find(
    (g) => g.week === week && (g.homeTeamId === teamId || g.awayTeamId === teamId)
  );
  if (!game) return null;
  return game.homeTeamId === teamId ? game.awayTeamId : game.homeTeamId;
}
