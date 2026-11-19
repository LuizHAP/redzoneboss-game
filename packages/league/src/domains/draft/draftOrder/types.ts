export type PlayoffFinish = 'wild_card' | 'divisional' | 'conference' | 'super_bowl' | 'champion';

export interface OrderTeam {
  teamId: string;
  winPercentage: number;
  strengthOfSchedule: number;
  finish: PlayoffFinish | null;
}

export interface DraftSlot {
  overall: number;
  round: number;
  pickInRound: number;
  teamId: string;
}
