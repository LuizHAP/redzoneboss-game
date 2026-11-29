// First guesses, tuned by playing; jobSecurity.simulation.test.ts keeps the rates inside bands.
export const JOB_START = { NEW_CAREER: 60, NEW_TEAM: 50 } as const;

export const JOB_WEIGHTS = { owner: 0.5, fans: 0.25, lockerRoom: 0.25 } as const;

export const STATUS_FROM = { SECURE: 70, STABLE: 50, PRESSURE: 35 } as const;

/** The last strength rank (1 is the strongest of 32) that gets each goal */
export const GOAL_UP_TO_RANK = { contend: 6, playoffs: 16, above_500: 26 } as const;

export const EXPECTED_WIN_RATE = { BEST: 0.72, WORST: 0.28 } as const;
export const TEAM_COUNT = 32;

export const DISMISSAL = {
  /** Nobody is dismissed by the streak rule up to this week */
  GRACE_WEEKS: 6,
  STREAK_GAMES: 3,
  STREAK_SCORE_UNDER: 20,
  BLACK_MONDAY_SCORE_UNDER: 30,
  BLACK_MONDAY_OWNER_UNDER: 20,
} as const;

export const TRUST_MODEL = {
  RANK_EDGE_PER_PLACE: 0.012,
  HOME_EDGE: 0.05,
  MIN_WIN_CHANCE: 0.1,
  MAX_WIN_CHANCE: 0.9,
  OWNER_SURPRISE: 10,
  OWNER_GOAL_GAP: 0.8,
  OWNER_GAP_CAP: 3,
  FANS_SURPRISE: 8,
  FANS_HIGH_SCORE: 30,
  ROOM_MARGIN: 5,
  ROOM_MARGIN_UNIT: 14,
  ROOM_MARGIN_CAP: 1.5,
  STREAK_LENGTH: 3,
  UPSET_BELOW: 0.4,
  UPSET_ABOVE: 0.6,
  BIG_MARGIN: 14,
  CLOSE_MARGIN: 3,
  GOAL_GAP_FACTOR: 1.5,
  TIE_LIMIT: 1,
} as const;

export const EMPLOYED_OFFER = { MIN_SCORE: STATUS_FROM.STABLE } as const;

export const OFFERS = {
  MIN: 3,
  MAX: 5,
  FIVE_FROM_WIN_RATE: 0.5,
  FOUR_FROM_WIN_RATE: 0.35,
} as const;
