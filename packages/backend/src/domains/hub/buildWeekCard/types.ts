import type { HubGame } from '@endzone/shared/types/hub';

export interface BuildWeekCardInput {
  currentWeek: number;
  teamGames: HubGame[];
  strength: { home: number; away: number } | null;
}
