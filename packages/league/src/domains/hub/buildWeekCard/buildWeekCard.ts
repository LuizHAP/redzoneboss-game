import type {
  HubGame,
  HubOffWeekReason,
  HubWeekCard,
  HubWeekCardState,
} from '@endzone/shared/types/hub';

import { advanceLabel } from './advanceLabel';
import type { BuildWeekCardInput } from './types';
import { playoffChoicesOf } from '../playoffChoices/playoffChoices';

function stateOf(input: BuildWeekCardInput, game: HubGame | null): HubWeekCardState {
  const { status } = input.season;
  if (status === 'completed') return 'seasonComplete';
  if (game?.status === 'in_progress') return 'inProgress';
  if (game?.status === 'completed') return 'weekDone';
  if (game) return 'gameDay';
  return status === 'regular' || status === 'playoffs' ? 'weekDone' : 'noGames';
}

function offWeekOf({ season, currentWeek, playoff }: BuildWeekCardInput): HubOffWeekReason {
  if (season.status === 'regular') {
    return currentWeek >= season.totalWeeks ? 'awaitingPlayoffs' : 'bye';
  }
  if (playoff.seed === null) return 'missedPlayoffs';
  return playoff.finish === null ? 'bye' : 'eliminated';
}

export function buildWeekCard(input: BuildWeekCardInput): HubWeekCard {
  const { currentWeek, teamGames, strength, season } = input;
  const game = teamGames.find((g) => g.week === currentWeek) ?? null;
  const nextGame =
    teamGames
      .filter((g) => g.week > currentWeek && g.status !== 'completed')
      .sort((a, b) => a.week - b.week)[0] ?? null;
  const state = stateOf(input, game);
  const showsStrength = state === 'gameDay' || state === 'inProgress';
  const playoffChoices = playoffChoicesOf({ ...input, game });

  return {
    state,
    game: state === 'seasonComplete' ? null : game,
    nextGame,
    strength: showsStrength ? strength : null,
    offWeek: state === 'weekDone' && !game ? offWeekOf(input) : null,
    advance:
      state === 'weekDone' ? { week: currentWeek, label: advanceLabel(season, currentWeek) } : null,
    ...(playoffChoices === null ? {} : { playoffChoices }),
  };
}
