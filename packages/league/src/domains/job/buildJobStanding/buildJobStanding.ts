import type { JobFactor, JobGoal, JobStanding, JobTrust } from '@endzone/shared/types/job';

import { clampTrust, goalPosition, jobScore, jobStatus } from '../jobStatus/jobStatus';

const FACTORS_SHOWN = 3;

export interface StandingRow {
  trust: JobTrust;
  deltas: JobTrust;
  factors: JobFactor[];
}

export interface JobStandingInput {
  goal: JobGoal;
  expectedWinRate: number;
  startTrust: number;
  /** The latest recorded games of this stint, the newest first */
  rows: StandingRow[];
  wins: number;
  gamesPlayed: number;
  /** The press answers not yet counted by a game: added to the trust, held between 0 and 100 */
  adjustment?: JobTrust;
}

export function buildJobStanding(input: JobStandingInput): JobStanding {
  const latest = input.rows[0];
  const base: JobTrust = latest?.trust ?? {
    owner: input.startTrust,
    fans: input.startTrust,
    lockerRoom: input.startTrust,
  };
  const adjustment = input.adjustment ?? { owner: 0, fans: 0, lockerRoom: 0 };
  const trust: JobTrust = {
    owner: clampTrust(base.owner + adjustment.owner),
    fans: clampTrust(base.fans + adjustment.fans),
    lockerRoom: clampTrust(base.lockerRoom + adjustment.lockerRoom),
  };
  const expectedWins = Math.round(input.expectedWinRate * input.gamesPlayed * 10) / 10;
  const score = jobScore(trust);
  return {
    ...trust,
    score,
    status: jobStatus(score),
    goal: input.goal,
    goalPosition: goalPosition(input.wins, expectedWins),
    wins: input.wins,
    expectedWins,
    deltas: latest?.deltas ?? { owner: 0, fans: 0, lockerRoom: 0 },
    factors: input.rows
      .flatMap((row) => row.factors)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, FACTORS_SHOWN),
  };
}
