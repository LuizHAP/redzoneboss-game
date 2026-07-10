/**
 * Football Scoring Values
 *
 * Single source of truth for how many points each scoring play is worth.
 * Every simulation engine (instant sim, live game, background workers)
 * MUST use these constants so all games score identically.
 */
export const SCORING = {
  /** Touchdown (before the try) */
  TOUCHDOWN: 6,

  /** Extra point kick after a touchdown */
  EXTRA_POINT: 1,

  /** Two-point conversion after a touchdown */
  TWO_POINT_CONVERSION: 2,

  /** Field goal */
  FIELD_GOAL: 3,

  /** Safety (awarded to the defense) */
  SAFETY: 2,
} as const;

export type ScoringPlayType = keyof typeof SCORING;
