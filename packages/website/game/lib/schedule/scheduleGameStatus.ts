import type { ScheduleGameView } from './types';

export function scheduleGameStatus(game: ScheduleGameView): string {
  switch (game.status) {
    case 'scheduled':
      return 'Scheduled';
    case 'in_progress':
      return `Live · Q${game.quarter ?? 1} ${game.timeRemaining ?? ''}`.trim();
    case 'completed':
      return 'Final';
    case 'postponed':
      return 'Postponed';
  }
}
