/**
 * NFL Game Constants
 *
 * Realistic values based on NFL statistics and rules.
 * Used for game simulation to ensure authentic outcomes.
 */

/**
 * Scoring averages per game (2024 NFL season)
 */
export const NFL_SCORING = {
  /** Average points scored per team per game */
  POINTS_PER_TEAM: 23.4,

  /** Average points for winning teams */
  WINNING_TEAM_POINTS: 27,

  /** Average points for losing teams */
  LOSING_TEAM_POINTS: 18,

  /** Percentage of games that end in ties (< 0.5%) */
  TIE_PERCENTAGE: 0.005,

  /** Extra point success rate */
  EXTRA_POINT_SUCCESS_RATE: 0.94,

  /** Two-point conversion success rate */
  TWO_POINT_SUCCESS_RATE: 0.48,
} as const;

/**
 * Yardage per play averages (2024 NFL season)
 */
export const NFL_YARDAGE = {
  /** Average yards per play (all plays) */
  YARDS_PER_PLAY: 5.6,

  /** Average yards per pass attempt */
  PASS_YARDS_PER_ATTEMPT: 7.0,

  /** Average yards per rush attempt */
  RUSH_YARDS_PER_ATTEMPT: 4.2,

  /** Pass completion percentage */
  PASS_COMPLETION_PERCENTAGE: 0.645,
} as const;

/**
 * Pass completion base rates by depth
 */
export const PASS_COMPLETION_RATES = {
  /** Short passes (0-9 yards) */
  SHORT: 0.72,

  /** Medium passes (10-19 yards) */
  MEDIUM: 0.58,

  /** Deep passes (20+ yards) */
  DEEP: 0.42,
} as const;

/**
 * Pass yardage ranges (in yards) for completed passes
 */
export const PASS_YARDAGE_RANGES = {
  /** Short passes */
  SHORT: {
    MIN: 2,
    MAX: 10,
    MEAN: 6,
  },

  /** Medium passes */
  MEDIUM: {
    MIN: 9,
    MAX: 20,
    MEAN: 14,
  },

  /** Deep passes */
  DEEP: {
    MIN: 18,
    MAX: 42,
    MEAN: 29,
  },
} as const;

/**
 * Run yardage distribution parameters
 */
export const RUN_YARDAGE_DISTRIBUTION = {
  /** Mean yards per carry - matches NFL_YARDAGE.RUSH_YARDS_PER_ATTEMPT (4.2) */
  MEAN: 4.2,

  /** Standard deviation */
  STD_DEV: 3,

  /** Maximum gain before "big play" bonus */
  MAX_NORMAL_GAIN: 20,

  /** Minimum loss */
  MIN_LOSS: -4,
} as const;

/**
 * Big play thresholds and bonuses
 */
export const BIG_PLAY_SETTINGS = {
  /** Minimum yards to be considered a "big play" */
  MIN_BIG_PLAY_YARDS: 20,

  /** Chance for RB big play based on speed (speed / DIVISOR). Lower = more big plays */
  RB_SPEED_DIVISOR: 400,

  /** Big play yardage bonus for runs */
  RUN_BONUS_MIN: 5,
  RUN_BONUS_MAX: 15,

  /** YAC (Yards After Catch) activation chance */
  YAC_CHANCE_MULTIPLIER: 0.35,

  /** YAC yardage range */
  YAC_MIN: 2,
  YAC_MAX: 8,
} as const;

/**
 * Field goal ranges and success rates
 */
export const FIELD_GOAL = {
  /** Maximum distance for reasonable FG attempt (yards from goal posts) */
  MAX_ATTEMPT_DISTANCE: 55,

  /** Distance from which coaches typically attempt FGs */
  TYPICAL_ATTEMPT_DISTANCE: 40,

  /** Distance from which coaches rarely attempt FGs */
  RARE_ATTEMPT_DISTANCE: 50,

  /** Success rates by distance */
  SUCCESS_RATES: {
    /** Chip shots (≤30 yards) */
    CHIPPY: 0.96,

    /** Short (31-40 yards) */
    SHORT: 0.88,

    /** Medium (41-50 yards) */
    MEDIUM: 0.75,

    /** Long (51-55 yards) */
    LONG: 0.6,

    /** Very long (56+ yards) */
    VERY_LONG: 0.4,
  } as const,

  /** Distance ranges */
  DISTANCE_RANGES: {
    CHIPPY_MAX: 30,
    SHORT_MAX: 40,
    MEDIUM_MAX: 50,
    LONG_MAX: 55,
  } as const,
} as const;

/**
 * Punting averages
 */
export const PUNTING = {
  /** Average punt distance (yards) */
  AVERAGE_DISTANCE: 45,

  /** Minimum punt distance */
  MIN_DISTANCE: 35,

  /** Maximum punt distance */
  MAX_DISTANCE: 55,

  /** Average return yards */
  AVERAGE_RETURN: 8,

  /** Maximum return yards */
  MAX_RETURN: 25,
} as const;

/**
 * Kickoff distances (from 25-yard line, modern NFL rules)
 */
export const KICKOFF = {
  /** Touchback line (yard line where kickoffs become touchbacks) */
  TOUCHBACK_LINE: 25,

  /** Minimum kick distance */
  MIN_DISTANCE: 55,

  /** Maximum kick distance */
  MAX_DISTANCE: 75,

  /** Average return yards */
  AVERAGE_RETURN: 22,

  /** Maximum return yards */
  MAX_RETURN: 40,
} as const;

/**
 * Turnover rates
 */
export const TURNOVER_RATES = {
  /** Base interception rate (incompletes that become INTs) */
  BASE_INTERCEPTION: 0.025, // 2.5% of incompletes

  /** Base fumble rate per carry */
  BASE_FUMBLE: 0.015, // 1.5% of carries

  /** Percentage of fumbles that are lost */
  FUMBLE_LOST_RATE: 0.5,
} as const;

/**
 * Sack rates and yardage
 */
export const SACK_SETTINGS = {
  /** Base sack rate per pass attempt */
  BASE_RATE: 0.06, // 6%

  /** Minimum sack yards */
  MIN_YARDS: 2,

  /** Maximum sack yards */
  MAX_YARDS: 12,

  /** Average sack yards */
  MEAN_YARDS: 6,
} as const;

/**
 * NFL Overtime Rules (current postseason format)
 * Regular season allows one 15-minute overtime period
 * Postseason uses modified sudden death (both teams get possession unless TD on first drive)
 */
export const OVERTIME = {
  /** Overtime period length in minutes (regular season) */
  PERIOD_LENGTH: 15,

  /** Maximum overtime periods (regular season only has 1) */
  MAX_PERIODS: 1,

  /**
   * Current NFL overtime rules (2023+ postseason format):
   * - Both teams get at least one possession UNLESS first team scores TD
   * - After both teams have had possession, next score wins (sudden death)
   * - Regular season: one 15-minute period, tie if still tied
   * - Postseason: continue until winner
   */
  RULES: {
    /** Does first team get possession? */
    COIN_TOSS_WINNER_GETS_BALL: true,

    /** Does first team's TD end the game immediately? */
    FIRST_TD_ENDS_GAME: true,

    /** Does first team's FG give ball to other team? */
    FIRST_FG_GIVES_BALL: true,

    /** Does no score on first drive give ball to other team? */
    NO_SCORE_GIVES_BALL: true,

    /** After both teams had possession, is it sudden death? */
    SUDDEN_DEATH_AFTER_BOTH_POSSESSIONS: true,
  } as const,
} as const;

/**
 * Game timing
 */
export const GAME_TIMING = {
  /** Quarter length in minutes */
  QUARTER_LENGTH: 15,

  /** Play clock duration in seconds */
  PLAY_CLOCK: 40,

  /** Two-minute warning time remaining */
  TWO_MINUTE_WARNING: 120,
} as const;

/**
 * Per-play game clock consumption (seconds elapsed between snaps).
 *
 * These are the ONLY source of how fast the quarter clock ticks down.
 * NFL teams average ~65 offensive snaps each (~130 combined) across 3600
 * seconds of game clock, so the blended average across all play types here
 * must land around ~33-40s/play or a game generates far too many (or too
 * few) plays for the 60 minutes of clock available.
 */
export const PLAY_TIMING = {
  /** Run, completed pass, sack, or punt — ball is tackled/covered in bounds and the clock keeps running until the next snap */
  CLOCK_RUNNING_PLAY: { MIN: 28, MAX: 42 },

  /** Incomplete pass — clock stops immediately, only brief administrative time before next snap */
  CLOCK_STOPPED_PLAY: { MIN: 5, MAX: 9 },

  /** Touchdown (run, pass, or screen) — only the play itself, the clock stops on the score */
  TOUCHDOWN_PLAY: { MIN: 5, MAX: 12 },
} as const;

/**
 * Red zone definitions
 */
export const RED_ZONE = {
  /** Starting yard line for red zone */
  START_YARD_LINE: 80,

  /** Goal line situation */
  GOAL_LINE_YARD_LINE: 95,
} as const;

/**
 * Fourth down decision heuristics
 */
export const FOURTH_DOWN = {
  /** Maximum distance to go for it in opponent territory */
  GO_FOR_IT_MAX_DISTANCE: 2,

  /** Maximum distance to go for it in opponent territory (late game) */
  GO_FOR_IT_MAX_DISTANCE_LATE: 5,

  /** Minimum yard line to attempt FG */
  FG_MIN_YARD_LINE: 35, // Roughly 52-yard FG attempt

  /** Maximum yard line to attempt FG (typical) */
  FG_MAX_YARD_LINE: 45, // Roughly 62-yard FG attempt (max realistic)

  /** Minimum yard line to punt from */
  PUNT_MIN_YARD_LINE: 50,
} as const;
