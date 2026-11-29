import type { HubTeamSummary } from './hub';

export const JOB_GOALS = ['contend', 'playoffs', 'above_500', 'rebuild'] as const;
export type JobGoal = (typeof JOB_GOALS)[number];

export const JOB_STATUSES = ['secure', 'stable', 'pressure', 'hot_seat'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_METERS = ['owner', 'fans', 'lockerRoom'] as const;
export type JobMeter = (typeof JOB_METERS)[number];

export const DISMISSAL_REASONS = ['losing_streak', 'black_monday'] as const;
export type DismissalReason = (typeof DISMISSAL_REASONS)[number];

export const COACH_FIRING_REASONS = ['job_score', 'owner'] as const;
export type CoachFiringReason = (typeof COACH_FIRING_REASONS)[number];

export const EMPLOYED_OFFER_STATUSES = ['waiting', 'taken', 'declined', 'expired'] as const;
export type EmployedOfferStatus = (typeof EMPLOYED_OFFER_STATUSES)[number];

export const JOB_FACTOR_CODES = [
  'home_win',
  'road_win',
  'upset_win',
  'big_win',
  'close_win',
  'home_loss',
  'road_loss',
  'upset_loss',
  'blowout_loss',
  'ahead_of_goal',
  'behind_goal',
  'streak',
] as const;
export type JobFactorCode = (typeof JOB_FACTOR_CODES)[number];

export type JobGoalPosition = 'ahead' | 'on_track' | 'behind';

export interface JobTrust {
  owner: number;
  fans: number;
  lockerRoom: number;
}

export interface JobFactor {
  week: number;
  meter: JobMeter;
  delta: number;
  code: JobFactorCode;
  /** The opponent's abbreviation, for the screen to word the reason */
  opponent: string | null;
}

export interface JobStanding extends JobTrust {
  score: number;
  status: JobStatus;
  goal: JobGoal;
  goalPosition: JobGoalPosition;
  wins: number;
  expectedWins: number;
  /** What the last recorded game moved; all zero before the first game */
  deltas: JobTrust;
  /** The biggest reasons of the latest games, the largest first, at most three */
  factors: JobFactor[];
}

export interface JobHistoryRow {
  week: number;
  /** `W 22-14 vs KC`, built by the server from the game */
  game: string;
  deltas: JobTrust;
  trust: JobTrust;
  score: number;
  factors: JobFactor[];
}

export interface JobPage {
  standing: JobStanding;
  strengthRank: number;
  history: JobHistoryRow[];
}

export interface JobOffer {
  id: string;
  team: HubTeamSummary & { conference: 'AFC' | 'NFC'; division: string };
  strengthRank: number;
  record: { wins: number; losses: number; ties: number };
  goal: JobGoal;
}

export interface EmployedOfferView extends JobOffer {
  status: 'waiting' | 'taken';
  /** The team the career coaches now */
  currentTeam: HubTeamSummary;
}

export interface DismissalView {
  id: string;
  team: HubTeamSummary;
  week: number;
  reason: DismissalReason;
  record: { wins: number; losses: number; ties: number };
  goal: JobGoal;
  trust: JobTrust;
  score: number;
  offers: JobOffer[];
}
