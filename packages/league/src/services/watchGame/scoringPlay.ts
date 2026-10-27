import type { NewPlay } from '@endzone/database/schema/schema';

export interface ScoringPlay {
  kind: 'touchdown' | 'field_goal' | 'safety' | 'extra_point' | 'two_point';
  points: number;
  /** The points went to the team without the ball: a return, a turnover or a safety. */
  byDefense: boolean;
}

const RETURNS = new Set(['kickoff', 'punt']);
const TURNOVERS = new Set(['interception', 'fumble']);

/** What a saved play scored and for whom; its row names the team that had the ball. */
export function scoringPlayOf(play: NewPlay): ScoringPlay | null {
  if (play.isScoring !== true) return null;
  if (play.playType === 'field_goal') return { kind: 'field_goal', points: 3, byDefense: false };
  if (play.playType === 'extra_point') return { kind: 'extra_point', points: 1, byDefense: false };
  if (play.playType === 'two_point_conversion') {
    return { kind: 'two_point', points: 2, byDefense: false };
  }
  // The engine saves a safety as the snap it was and only marks it in the description.
  if (/safety/i.test(play.result) || /safety/i.test(play.description)) {
    return { kind: 'safety', points: 2, byDefense: true };
  }
  return {
    kind: 'touchdown',
    points: 6,
    byDefense: RETURNS.has(play.playType) || TURNOVERS.has(play.result),
  };
}
