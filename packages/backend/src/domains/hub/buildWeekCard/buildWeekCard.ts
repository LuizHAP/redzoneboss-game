import type { HubGame, HubWeekCard, HubWeekCardState } from '@endzone/shared/types/hub';

import type { BuildWeekCardInput } from './types';

function stateOf(game: HubGame | null, nextGame: HubGame | null): HubWeekCardState {
  if (!game) return nextGame ? 'weekDone' : 'noGames';
  if (game.status === 'in_progress') return 'inProgress';
  if (game.status === 'completed') return 'weekDone';
  return 'gameDay';
}

export function buildWeekCard({
  currentWeek,
  teamGames,
  strength,
}: BuildWeekCardInput): HubWeekCard {
  const game = teamGames.find((g) => g.week === currentWeek) ?? null;
  const nextGame =
    teamGames
      .filter((g) => g.week > currentWeek && g.status !== 'completed')
      .sort((a, b) => a.week - b.week)[0] ?? null;
  const state = stateOf(game, nextGame);
  const showsStrength = state === 'gameDay' || state === 'inProgress';

  return { state, game, nextGame, strength: showsStrength ? strength : null };
}
