export type Position =
  | 'QB'
  | 'RB'
  | 'FB'
  | 'WR'
  | 'TE'
  | 'LT'
  | 'LG'
  | 'C'
  | 'RG'
  | 'RT'
  | 'DE'
  | 'DT'
  | 'NT'
  | 'OLB'
  | 'ILB'
  | 'MLB'
  | 'CB'
  | 'FS'
  | 'SS'
  | 'K'
  | 'P'
  | 'LS';

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: Position;
  teamId: string | null;
  number: number;
  age: number;
  height: number; // in inches
  weight: number; // in pounds
  college: string;
  experience: number; // years in league
  overallRating: number;
  salary: number;
  contractYears: number;
  status?:
    | 'active'
    | 'inactive'
    | 'injured_reserve'
    | 'practice_squad'
    | 'free_agent'
    | 'suspended'
    | 'retired';
}

export interface PlayerStats {
  playerId: string;
  seasonYear: number;
  gamesPlayed: number;
  // Passing
  passingYards?: number;
  passingTouchdowns?: number;
  interceptions?: number;
  completions?: number;
  attempts?: number;
  // Rushing
  rushingYards?: number;
  rushingTouchdowns?: number;
  carries?: number;
  // Receiving
  receivingYards?: number;
  receivingTouchdowns?: number;
  receptions?: number;
  targets?: number;
  // Defense
  tackles?: number;
  sacks?: number;
  forcedFumbles?: number;
  defensiveInterceptions?: number;
}
