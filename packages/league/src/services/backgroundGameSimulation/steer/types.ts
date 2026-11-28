import type { Database } from '@endzone/database/types';

export interface FinalScore {
  home: number;
  away: number;
}

export interface SteerOptions {
  seedVariation: number;
  keep: (tx: Database, finalScore: FinalScore) => Promise<boolean>;
}
