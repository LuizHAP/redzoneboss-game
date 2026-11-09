import type { HubGame, HubRecapOffReason, HubWeekRecap } from '@endzone/shared/types/hub';

import type { BuildWeekRecapInput } from './types';
import { selectWeekGames } from '../buildHubSnapshot/selectTeamGames';

function isClosed(week: number, { games, season }: BuildWeekRecapInput): boolean {
  const weekGames = games.filter((game) => game.week === week);
  if (!weekGames.some((game) => game.status === 'completed')) return false;
  if (games.some((game) => game.week > week && game.status === 'completed')) return false;
  return week < season.displayedWeek || season.status === 'completed';
}

function offReasonOf(isPlayoff: boolean, { playoff }: BuildWeekRecapInput): HubRecapOffReason {
  if (!isPlayoff) return 'bye';
  if (playoff.seed === null) return 'outOfPlayoffs';
  return playoff.finish === null ? 'firstRoundBye' : 'eliminated';
}

const plays = (game: HubGame, teamId: string) =>
  game.home.team.id === teamId || game.away.team.id === teamId;

// The address that asks for a recap is not trusted: only the latest closed week gets one.
export function buildWeekRecap(input: BuildWeekRecapInput): HubWeekRecap | null {
  const { week, teamId } = input;
  if (!isClosed(week, input)) return null;

  const weekGames = selectWeekGames(input.games, week);
  const teamGame = weekGames.find((game) => plays(game, teamId)) ?? null;
  const playoffRound = weekGames[0]?.playoffRound ?? null;
  return {
    week,
    playoffRound,
    teamGame,
    offReason: teamGame === null ? offReasonOf(playoffRound !== null, input) : null,
    games: weekGames.filter((game) => game !== teamGame),
    highlights: input.highlights,
  };
}
