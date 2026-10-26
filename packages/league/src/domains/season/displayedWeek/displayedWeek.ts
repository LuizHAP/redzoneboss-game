import type { GameStatus } from '../../../repositories/game/iGameRepository';
import { findCurrentWeek } from '../findCurrentWeek/findCurrentWeek';

interface SeasonWeeks {
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number | null;
  totalWeeks: number;
}

// The playoff rounds are scheduled by advancing, so a finished round would otherwise read as the
// next, empty week; the season's own week is the one to close.
export function displayedWeek(
  games: Array<{ week: number; status: GameStatus }>,
  season: SeasonWeeks
): number {
  if (season.status === 'playoffs' || season.status === 'completed') {
    return season.currentWeek ?? season.totalWeeks + 1;
  }
  return Math.min(findCurrentWeek(games), season.totalWeeks);
}
