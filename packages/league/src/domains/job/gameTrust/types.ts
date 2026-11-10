import type { JobFactorCode, JobMeter, JobTrust } from '@endzone/shared/types/job';

export interface GameTrustInput {
  pointsFor: number;
  pointsAgainst: number;
  home: boolean;
  ownRank: number;
  opponentRank: number;
  /** Wins (a tie is half) and games the team had before this one */
  winsBefore: number;
  gamesBefore: number;
  expectedWinRate: number;
  /** Positive for wins in a row, negative for losses in a row, before this game */
  streakBefore: number;
}

export interface TrustFactor {
  meter: JobMeter;
  delta: number;
  code: JobFactorCode;
}

export interface GameTrustChange {
  deltas: JobTrust;
  factors: TrustFactor[];
  /** The streak after this game, for the next one */
  streakAfter: number;
}
