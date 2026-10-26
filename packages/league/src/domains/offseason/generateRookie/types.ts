export interface RetiringPlayer {
  playerId: string;
  position: string;
  teamId: string;
  status: string;
  number: number;
  isStarter: boolean;
  depthChartPosition: number | null;
}

export interface RookieContext {
  // The position's typical build in the league, and the colleges players come from.
  bodyOf: (position: string) => { height: number; weight: number };
  colleges: readonly string[];
  // Names already in the career, which a rookie never repeats.
  takenNames: Set<string>;
  salary: number;
}

export interface Rookie {
  firstName: string;
  lastName: string;
  position: string;
  teamId: string;
  number: number;
  age: number;
  experience: number;
  overallRating: number;
  height: number;
  weight: number;
  college: string;
  salary: number;
  contractYears: number;
  status: string;
  isStarter: boolean;
  depthChartPosition: number | null;
}
