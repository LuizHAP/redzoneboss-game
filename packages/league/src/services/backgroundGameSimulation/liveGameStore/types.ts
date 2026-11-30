import type { Calibration } from '@endzone/shared/types/calibration';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';
import type { z } from 'zod';

import type { situationSchema } from './situationSchema';

export type Situation = z.infer<typeof situationSchema>;

export interface LiveGameRecord {
  snap: number;
  situation: Situation;
  answer: unknown;
}

// Both teams as the opening kickoff found them, kept with the live game for its every snap.
export interface LiveRosters {
  homeQB?: string | undefined;
  awayQB?: string | undefined;
  homeRBs?: string[] | undefined;
  awayRBs?: string[] | undefined;
  homeWRs?: string[] | undefined;
  awayWRs?: string[] | undefined;
  homeTeamAbbreviation?: string | undefined;
  awayTeamAbbreviation?: string | undefined;
  playerNames: [string, string][];
  playerOVRs: [string, number][];
  sharedHomeRoster?: SimulationTeamRoster | undefined;
  sharedAwayRoster?: SimulationTeamRoster | undefined;
  // The tuning numbers the game started with, so a later change of the database leaves it alone
  calibration?: Calibration | undefined;
  // A career game draws injuries; the choice is made once, at the kickoff
  drawInjuries?: boolean | undefined;
  startingIds?: string[] | undefined;
}
