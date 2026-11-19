import type { PotentialGrade } from '@endzone/shared/types/draft';

export interface ClassContext {
  bodyOf: (position: string) => { height: number; weight: number };
  colleges: readonly string[];
  takenNames: Set<string>;
  ceilingOf: (prospect: { position: string; overallRating: number; age: number }) => number;
}

export interface GeneratedProspect {
  firstName: string;
  lastName: string;
  position: string;
  age: number;
  height: number;
  weight: number;
  college: string;
  overallRating: number;
  potential: PotentialGrade;
  rangeLow: number;
  rangeHigh: number;
  rank: number;
}
