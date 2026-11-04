export type PlayerStatus =
  | 'active'
  | 'inactive'
  | 'injured_reserve'
  | 'practice_squad'
  | 'free_agent'
  | 'suspended'
  | 'retired';

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  age: number;
  height: number;
  weight: number;
  college: string;
  photoUrl?: string | null;
  experience: number;
  overallRating: number;
  salary: number;
  contractYears: number;
  status: PlayerStatus;
  isStarter: boolean;
  depthChartPosition: number | null;
}

export interface RosterData {
  all: Player[];
  active: Player[];
  inactive: Player[];
  injuredReserve: Player[];
  practiceSquad: Player[];
}

export interface RosterCounts {
  total: number;
  active: number;
  inactive: number;
  injuredReserve: number;
  practiceSquad: number;
  maxActive: number;
  maxPracticeSquad: number;
}

export type RosterTab = 'all' | 'active' | 'inactive' | 'injured_reserve' | 'practice_squad';

export interface PositionGroup {
  position: string;
  players: Player[];
}
