import { playoffWeekOf } from '@endzone/shared/utils/playoffWeeks';

// A completed season's current week is one past the Super Bowl, a week with no games.
export function defaultScheduleWeek(season: { currentWeek: number; totalWeeks: number }): number {
  return Math.min(season.currentWeek, playoffWeekOf(season.totalWeeks, 'super_bowl'));
}
