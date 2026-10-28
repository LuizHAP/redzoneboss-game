import type { Season } from '@endzone/database/schema/seasons';

// An abandoned run frees the career after this long without a closed week; a step takes seconds.
export const FAST_FORWARD_LAPSE_MS = 3 * 60_000;

export type FastForwardTarget =
  | { kind: 'week'; week: number }
  | { kind: 'regularSeasonEnd' }
  | { kind: 'superBowl' }
  | { kind: 'nextSeason' };

export interface FastForwardMark {
  adminUserId: string;
  target: FastForwardTarget;
  fromYear: number;
  fromWeek: number;
  startedAt: string;
  touchedAt: string;
}

export interface CareerPosition {
  seasonId: string;
  year: number;
  week: number;
  totalWeeks: number;
  stage: Season['status'];
}

export type TeamWeek =
  | { kind: 'played'; gameId: string; teamScore: number; opponentScore: number; opponentId: string }
  | { kind: 'bye' }
  | { kind: 'out' };

export type ClosedStep = { kind: 'week'; week: number; team: TeamWeek } | { kind: 'offseason' };

export interface FastForwardStep {
  closed: ClosedStep;
  position: CareerPosition;
  ms: number;
}
