import type { CoachFiringReason, JobGoal, JobTrust } from '@endzone/shared/types/job';

export interface RegularResult {
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
}

export interface TeamSeasonReplay {
  teamId: string;
  trust: JobTrust;
  score: number;
  record: { wins: number; losses: number; ties: number };
  goal: JobGoal;
}

export interface AiFiring extends TeamSeasonReplay {
  reason: CoachFiringReason;
}
