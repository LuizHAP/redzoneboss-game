import type { Season } from '@endzone/database/schema/seasons';
import type { DismissalReason } from '@endzone/shared/types/job';
import type { PlayoffRound } from '@endzone/shared/types/season';

// An abandoned run frees the career after this long without a closed week; a step takes seconds.
export const FAST_FORWARD_LAPSE_MS = 3 * 60_000;

export type FastForwardScenario =
  | { kind: 'alive'; round: PlayoffRound }
  | { kind: 'eliminated'; round: PlayoffRound }
  | { kind: 'champion' }
  | { kind: 'fired' };

export type FastForwardTarget =
  | { kind: 'week'; week: number }
  | { kind: 'regularSeasonEnd' }
  | { kind: 'superBowl' }
  | { kind: 'nextSeason' }
  | { kind: 'scenario'; scenario: FastForwardScenario };

/** A team game whose attempts go on in the next call */
export interface SteeringProgress {
  gameId: string;
  tried: number;
}

export interface MarkProgress {
  steering?: SteeringProgress;
  steeredGames: number;
  attempts: number;
}

export interface FastForwardMark {
  adminUserId: string;
  target: FastForwardTarget;
  fromYear: number;
  fromWeek: number;
  startedAt: string;
  touchedAt: string;
  steering?: SteeringProgress;
  steeredGames?: number;
  attempts?: number;
}

export interface CareerPosition {
  seasonId: string;
  year: number;
  week: number;
  totalWeeks: number;
  stage: Season['status'];
}

export type TeamWeek =
  | {
      kind: 'played';
      gameId: string;
      teamScore: number;
      opponentScore: number;
      opponentId: string;
      steered?: boolean;
    }
  | { kind: 'bye' }
  | { kind: 'out' };

export type ClosedStep =
  | { kind: 'week'; week: number; team: TeamWeek }
  | { kind: 'offseason' }
  | { kind: 'pending'; week: number };

export interface FastForwardStep {
  closed: ClosedStep;
  position: CareerPosition;
  ms: number;
  /** A dismissal the closed week wrote */
  dismissal: DismissalReason | null;
}
