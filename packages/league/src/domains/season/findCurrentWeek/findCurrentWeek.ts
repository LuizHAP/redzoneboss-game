import type { GameStatus } from '../../../repositories/game/iGameRepository';

/**
 * Games still being simulated in the background count as unfinished: skipping them would report
 * the next week while this one is being played.
 */
export function findCurrentWeek(games: Array<{ week: number; status: GameStatus }>): number {
  const unfinishedWeeks = games.filter((g) => g.status !== 'completed').map((g) => g.week);
  if (unfinishedWeeks.length > 0) return Math.min(...unfinishedWeeks);

  const completedWeeks = games.map((g) => g.week);
  if (completedWeeks.length > 0) return Math.max(...completedWeeks) + 1;

  return 1;
}
