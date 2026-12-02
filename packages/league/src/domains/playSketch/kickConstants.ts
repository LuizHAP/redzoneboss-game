import { FIELD_WIDTH, MAX_X } from './sketchConstants';

export const END_LINE = MAX_X;
export const KICKOFF_SPOT = 35;
/** The holder sets the ball 7 yards behind the line, as `playPath.ts` draws it */
export const HOLD_BACK = 7;
export const EXTRA_POINT_LINE = 85;
export const PUNTER_BACK = 13;
export const PUNTER_FLOOR = -5;

/** The lane a missed kick passes outside the upright, as a share of the width */
export const UPRIGHT_LANES = { left: 0.36, right: 0.64 } as const;
/** A good kick passes the posts within this many yards of the middle */
export const UPRIGHT_REACH = 3;
export const GOAL_HALF_WIDTH = FIELD_WIDTH / 2;

export const KICKOFF_T = { foot: 0.24, landing: 0.56, end: 0.95, rest: 0.8 } as const;
export const PUNT_T = { foot: 0.28, landing: 0.62, end: 0.95, fairCatch: 0.7, rest: 0.85 } as const;
export const PLACE_T = { foot: 0.3, landing: 0.8, end: 0.9, blockedDown: 0.45 } as const;
