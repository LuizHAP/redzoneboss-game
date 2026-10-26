import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type {
  HubOffWeekReason,
  HubSeason,
  HubSeasonResult,
  HubWeekCard,
} from '@endzone/shared/types/hub';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { WeekCardHeaderProps } from './types';

import { phaseLabel } from '@game/components/career/careerBar/phaseLabel';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';

const OFF_WEEK: Record<HubOffWeekReason, Pick<WeekCardHeaderProps, 'subtitle' | 'badge'>> = {
  bye: { subtitle: 'No game scheduled', badge: { label: 'Bye', tone: 'muted' } },
  awaitingPlayoffs: { subtitle: 'Regular season', badge: { label: 'No game', tone: 'muted' } },
  missedPlayoffs: { subtitle: 'Playoffs', badge: { label: 'Out', tone: 'out' } },
  eliminated: { subtitle: 'Playoffs', badge: { label: 'Eliminated', tone: 'out' } },
};

function weekTitle(season: HubSeason, week: number): string {
  const round = roundOfWeek(season.totalWeeks, week);
  return round === null ? `Week ${week}` : ROUND_NAMES[round];
}

export function weekCardHeaderFor(
  weekCard: HubWeekCard,
  season: HubSeason,
  seasonResult: HubSeasonResult | null
): WeekCardHeaderProps {
  const { state, game, offWeek } = weekCard;
  if (state === 'seasonComplete' && seasonResult !== null) {
    return {
      title: 'Super Bowl',
      subtitle: `${season.year} season`,
      badge: { label: 'Season complete', tone: 'muted' },
    };
  }
  if (state === 'weekDone' && !game && offWeek !== null) {
    return { title: weekTitle(season, season.currentWeek), ...OFF_WEEK[offWeek] };
  }
  if (state === 'noGames' || !game) {
    const started = season.status !== 'upcoming' && season.status !== 'preseason';
    return {
      title: 'Season',
      subtitle: `${season.year} ${phaseLabel(season.status)}`,
      badge: { label: started ? 'Complete' : 'Not started', tone: 'muted' },
    };
  }
  const badge: WeekCardHeaderProps['badge'] =
    state === 'inProgress'
      ? { label: 'Live', tone: 'live' }
      : state === 'weekDone'
        ? { label: 'Final', tone: 'muted' }
        : { label: 'Game day', tone: 'primary' };
  return {
    title: game.playoffRound === null ? `Week ${game.week}` : ROUND_NAMES[game.playoffRound],
    subtitle: gameDateLabel(game.scheduledDate),
    badge,
  };
}
