import type { InjuryName } from '@endzone/shared/types/injury';

export interface OpenInjury {
  id: string;
  playerId: string;
  name: InjuryName;
  weeksLeft: number;
  seasonEnding: boolean;
  returnWeek: number | null;
  irWeek: number | null;
  irWeeksLeft: number | null;
  canActivate: boolean;
  activateBlockedBy: string | null;
}

export interface CurrentWeek {
  seasonId: string;
  week: number;
}
