import type { InjuryRow } from '@endzone/database/schema/injuries';

import type { CurrentWeek, OpenInjury } from './types';

export const MIN_WEEKS_ON_IR = 4;

export function irWeeksLeftOf(row: InjuryRow, current: CurrentWeek): number | null {
  if (row.irWeek === null || row.seasonId !== current.seasonId) return null;
  return Math.max(0, MIN_WEEKS_ON_IR - (current.week - row.irWeek));
}

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

export function toOpenInjury(row: InjuryRow, current: CurrentWeek): OpenInjury {
  const irWeeksLeft = irWeeksLeftOf(row, current);
  const blockedBy =
    row.status === 'open'
      ? row.seasonEnding
        ? 'out for the season'
        : `${plural(row.weeksLeft, 'week')} left on the injury`
      : irWeeksLeft !== null && irWeeksLeft > 0
        ? `${irWeeksLeft} more ${irWeeksLeft === 1 ? 'week' : 'weeks'} on IR`
        : null;
  return {
    id: row.id,
    playerId: row.playerId,
    name: row.name,
    weeksLeft: row.weeksLeft,
    seasonEnding: row.seasonEnding,
    returnWeek: row.seasonEnding ? null : row.week + row.weeksOut + 1,
    irWeek: row.irWeek,
    irWeeksLeft,
    canActivate: blockedBy === null,
    activateBlockedBy: blockedBy,
  };
}
