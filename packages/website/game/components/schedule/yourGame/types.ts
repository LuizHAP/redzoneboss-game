import type { ScheduleGameView } from '@game/lib/schedule/types';

export interface YourGameProps {
  game: ScheduleGameView;
  teamId: string;
  // "Week 8" or the playoff round's name.
  weekLabel: string;
}
