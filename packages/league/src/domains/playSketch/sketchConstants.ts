/** The moment the ball is snapped: before it both teams stand in their line-up. */
export const SNAP_T = 0.12;

export const FIELD_WIDTH = 53.3;
export const MIDDLE = FIELD_WIDTH / 2;

/** The lane a pass to each third lands in, as a share of the width (the play path uses the same). */
export const PASS_LANES = { left: 0.28, middle: 0.5, right: 0.72 } as const;

/** Run gaps, in yards from the ball across the line. */
export const RUN_GAPS = { left: -5, middle: 0, right: 5 } as const;

/** Mixed into the snap's seed, so the sketch's rolls never touch the game's. */
export const SKETCH_SALT = 0x5ce7c4;

export const MIN_X = -10;
export const MAX_X = 110;

/** Mixed into a follow-up kick's seed, so a try and a kickoff never roll the snap's numbers. */
export const KICK_SALT = 0x4b1c9d;
