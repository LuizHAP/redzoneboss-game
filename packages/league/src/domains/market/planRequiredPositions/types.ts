import type { AiSigning } from '../planAiSignings/planAiSignings';

export interface RosterEntry {
  playerId: string;
  position: string;
  squad: 'active' | 'practice_squad';
  overall: number;
  ceiling: number;
  isStarter: boolean;
  salary: number;
}

export interface RequiredPositionTeam {
  teamId: string;
  space: number;
  roster: RosterEntry[];
}

export interface RequiredPositionPlan {
  promotions: { teamId: string; playerId: string }[];
  signings: AiSigning[];
  releases: string[];
}
