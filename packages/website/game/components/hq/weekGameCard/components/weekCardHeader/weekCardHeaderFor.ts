import type { HubSeason, HubWeekCard } from '@endzone/shared/types/hub';

import type { WeekCardHeaderProps } from './types';

import { phaseLabel } from '@game/components/career/careerBar/phaseLabel';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';

export function weekCardHeaderFor(weekCard: HubWeekCard, season: HubSeason): WeekCardHeaderProps {
  const { state, game } = weekCard;
  if (state === 'weekDone' && !game) {
    return {
      title: `Week ${season.currentWeek}`,
      subtitle: 'No game scheduled',
      badge: { label: 'Bye', tone: 'muted' },
    };
  }
  if (state === 'noGames' || !game) {
    return {
      title: 'Season',
      subtitle: `${season.year} ${phaseLabel(season.status)}`,
      badge: { label: 'Complete', tone: 'muted' },
    };
  }
  const badge: WeekCardHeaderProps['badge'] =
    state === 'inProgress'
      ? { label: 'Live', tone: 'live' }
      : state === 'weekDone'
        ? { label: 'Final', tone: 'muted' }
        : { label: 'Game day', tone: 'primary' };
  return { title: `Week ${game.week}`, subtitle: gameDateLabel(game.scheduledDate), badge };
}
