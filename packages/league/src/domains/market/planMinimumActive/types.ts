import type { AiSigning } from '../planAiSignings/planAiSignings';

export interface MinimumActiveEntry {
  playerId: string;
  position: string;
  squad: 'active' | 'practice_squad';
  overall: number;
  age: number;
}

export interface MinimumActiveTeam {
  teamId: string;
  space: number;
  roster: MinimumActiveEntry[];
}

export interface Filling {
  teamId: string;
  space: number;
  active: MinimumActiveEntry[];
}

export interface MinimumActivePlan {
  promotions: { teamId: string; playerId: string }[];
  signings: AiSigning[];
}
