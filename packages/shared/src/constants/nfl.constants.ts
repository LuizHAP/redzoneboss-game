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
 * Pass yardage ranges (in yards) for completed passes. NFL completions in 2024-25 gained about
 * 8.5 yards on throws under 10 air yards, 18 on throws of 10-19 and 33 on deeper ones.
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
    MIN: 10,
    MAX: 21,
    MEAN: 15.5,
  },

  /** Deep passes */
  DEEP: {
    MIN: 20,
    MAX: 43,
    MEAN: 31.5,
  },
} as const;

/**
 * Run yardage distribution parameters
 */
export const RUN_YARDAGE_DISTRIBUTION = {
  /** Mean gain of a run that gets past the line, before any big-play bonus */
  MEAN: 3.1,

  /** Standard deviation */
  STD_DEV: 2.6,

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
  RB_SPEED_DIVISOR: 600,

  /**
   * Big play yardage bonus for runs. NFL designed runs in 2024-25 gained 10-19 yards 8.1% of the
   * time, 20-29 1.3%, 30-39 0.4% and 40+ 0.5%.
   */
  RUN_BONUS_MIN: 4,
  RUN_BONUS_MAX: 16,

  /** YAC (Yards After Catch) activation chance */
  YAC_CHANCE_MULTIPLIER: 0.35,

  /** YAC yardage range */
  YAC_MIN: 2,
  YAC_MAX: 6,

  /** Share of big-play runs and of catches with YAC that break into the open field */
  RUN_BREAKAWAY_CHANCE: 0.12,
  CATCH_BREAKAWAY_CHANCE: 0.15,

  /** Open-field yards: the minimum plus an exponential tail with this mean */
  BREAKAWAY_MIN_YARDS: 8,
  BREAKAWAY_MEAN_YARDS: 30,

  /**
   * A receiver in the open field is run down sooner than a back: NFL passers in 2023-25
   * completed 5.7-6.1 passes of 20+ yards a game but only 0.84-0.99 of 40+.
   */
  CATCH_BREAKAWAY_MEAN_YARDS: 16,
} as const;

/**
 * QB scrambles. In 2024-25 NFL passers ran on about 5% of their dropbacks off 3rd down and 6.4%
 * on it, for 7.7 yards a run: a third of them under 5 yards and one in twenty 20+.
 */
export const SCRAMBLE = {
  /** Chance a dropback other than a screen turns into a scramble, off 3rd down and on it */
  EARLY_DOWN_RATE: 0.062,
  PASSING_DOWN_RATE: 0.078,

  /** Scale of the gamma(2) yards a scramble gains: the mean is twice this */
  YARDS_SCALE: 3.85,
} as const;

/**
 * How often NFL coaches went for two in 2023-25, by the scoring team's lead after the touchdown
 * (negative when behind): in the 4th quarter and overtime, and before it.
 */
export const TWO_POINT: {
  LATE: Readonly<Record<number, number>>;
  EARLY: Readonly<Record<number, number>>;
  OTHERWISE: number;
} = {
  LATE: {
    [-16]: 0.8,
    [-13]: 1,
    [-12]: 0.5,
    [-11]: 0.15,
    [-10]: 1,
    [-9]: 0.45,
    [-8]: 0.4,
    [-5]: 1,
    [-2]: 1,
    [-1]: 0.15,
    0: 0,
    1: 1,
    4: 0.45,
    5: 1,
    10: 0.1,
    12: 0.8,
    14: 0.12,
    15: 0.15,
  },
  EARLY: {
    [-12]: 0.15,
    [-11]: 0.1,
    [-10]: 0.5,
    [-5]: 0.45,
    [-2]: 0.55,
    0: 0,
    1: 0.5,
    4: 0.15,
    5: 0.4,
    6: 0,
    7: 0.08,
    12: 0.1,
  },
  OTHERWISE: 0.015,
};

/**
 * Extra point tries
 */
export const EXTRA_POINT = {
  /** Share of attempts blocked: 31 of 3,672 in the 2023-25 regular seasons (nflverse) */
  BLOCK_RATE: 0.0085,
};

/**
 * Field goal ranges and success rates
 */
export const FIELD_GOAL = {
  /** Share of attempts blocked: 58 of 3,263 in 2023-25 */
  BLOCK_RATE: 0.018,

  /** Maximum distance for reasonable FG attempt (yards from goal posts) */
  MAX_ATTEMPT_DISTANCE: 58,

  /** Distance from which coaches typically attempt FGs */
  TYPICAL_ATTEMPT_DISTANCE: 40,

  /** Distance from which coaches rarely attempt FGs */
  RARE_ATTEMPT_DISTANCE: 50,

  /** The NFL record (Cam Little, 2025): no kick from farther is good */
  RECORD_DISTANCE: 68,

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
  PERIOD_LENGTH: 10,

  /** Maximum overtime periods (regular season only has 1) */
  MAX_PERIODS: 1,

  /** Postseason overtime periods are 15 minutes and go on until someone scores */
  POSTSEASON_PERIOD_LENGTH: 15,

  /** A cap so a simulation always ends: only a game neither side can ever score in reaches it */
  POSTSEASON_MAX_PERIODS: 100,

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
  /**
   * Run, completed pass, sack, or punt — ball is tackled/covered in bounds and the clock keeps running until the next snap.
   * Away from the end of a half NFL offenses snapped the next play 37 seconds later on average in
   * 2023-25, in bounds or out.
   */
  CLOCK_RUNNING_PLAY: { MIN: 30, MAX: 44 },

  /** Incomplete pass — the clock stops; NFL offenses snapped again 5 seconds later on average */
  CLOCK_STOPPED_PLAY: { MIN: 3, MAX: 7 },

  /** Touchdown (run, pass, or screen) — only the play itself, the clock stops on the score */
  TOUCHDOWN_PLAY: { MIN: 5, MAX: 12 },

  /**
   * A play that ends in bounds in a hurry-up offense, at the end of a half or late in a game the
   * offense is chasing: NFL offenses snapped the next one 25 seconds later on average in 2023-25.
   */
  HURRY_UP_PLAY: { MIN: 16, MAX: 34 },

  /**
   * The same play with 30 seconds or less left and no timeout: NFL offenses snapped again (to
   * spike, mostly) 15 seconds later on average in 2023-25, 11 to 20 for most of them.
   */
  LAST_SECONDS_PLAY: { WITHIN: 30, MIN: 10, MAX: 20 },

  /** A hurry-up play that ends out of bounds, where the clock stops: 27% of them, 6 seconds */
  HURRY_UP_OUT_OF_BOUNDS: { SHARE: 0.27, MIN: 4, MAX: 8 },
} as const;

/**
 * Timeouts. NFL teams in 2023-25 used 7.65 of their 12 a game: 2.8 in the last two minutes of the
 * 1st half, 2.9 in the last five of the game and 1.8 before then, which barely touch the clock.
 */
export const TIMEOUTS = {
  PER_HALF: 3,
  OVERTIME: 2,
  /** A playoff overtime gives each team three timeouts for every two periods */
  POSTSEASON_OVERTIME: 3,

  /** Seconds a play takes off the clock when a timeout follows it: a 6-second median */
  PLAY_SECONDS: { MIN: 5, MAX: 8 },

  /**
   * Chance per snap that a team calls a timeout that saves no time, to beat the play clock or
   * talk over a call: NFL teams called one in the 3rd quarter, and one up by 9 or more in the
   * last five minutes, as often as early in the game
   */
  NO_CLOCK_RATE: 0.015,

  /**
   * Chance per snap that an offense ahead in the 4th quarter, running the play clock down, calls
   * one to beat it: NFL teams that won by 9 or more called 0.6 on offense in the 4th quarter in
   * 2023-25, and ended 31% of those games with all three, against 65% here without it
   */
  LEADER_PLAY_CLOCK_RATE: 0.035,

  /**
   * Chance an offense behind or tied in the last two minutes of the game stops the clock with a
   * timeout after a play in bounds, rather than hurrying to the line or throwing to the sideline
   */
  LATE_OFFENSE_RATE: 0.6,

  /**
   * Chance a defense behind late in the game stops the clock after a play in bounds before the
   * two-minute warning; inside it, it always does
   */
  LATE_DEFENSE_RATE: 0.75,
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
 * Fumbles NFL offenses lost in 2023-25: 0.68% of designed runs, 43% of the 1.56% that came loose,
 * 6.1% of sacks and 0.54% of completions, about 0.33, 0.30 and 0.23 a game.
 */
export const FUMBLES = {
  RUN_RATE: 0.0156,
  RUN_LOST_SHARE: 0.43,
  LOST_ON_SACK: 0.061,
  LOST_AFTER_CATCH: 0.0054,
} as const;

/**
 * How often a takeaway or a kick is returned for a touchdown in the NFL
 */
export const RETURN_TOUCHDOWN = {
  /** Share of interceptions returned for a touchdown (pick-six) */
  INTERCEPTION: 0.07,

  /** Share of lost fumbles returned for a touchdown: 4% of runs and catches, 13.5% of sacks */
  FUMBLE: 0.04,
  STRIP_SACK: 0.135,

  /** Share of returned kickoffs taken back for a touchdown (5 of about 1,925 in 2025) */
  KICKOFF: 0.0026,

  /** Share of returned punts taken back for a touchdown */
  PUNT: 0.012,
} as const;

/**
 * Where NFL passers threw in 2023-25, sacks out: left 38.0%, middle 20.8%, right 41.2% of 53,345
 */
export const PASS_SIDE = {
  LEFT: 0.38,
  MIDDLE: 0.208,
  RIGHT: 0.412,
} as const;

/**
 * Return yards of a takeaway that is not a touchdown, in the NFL in 2023-25. Interceptions (1,095):
 * 44% go nowhere, the rest average 15.9 with the 90th percentile of all at 28. Lost fumbles (674):
 * 78% go nowhere, the rest average 9.1 with the 90th percentile of all at 6.
 */
export const RETURN_YARDS = {
  INTERCEPTION: { ZERO_SHARE: 0.44, RETURNED_MEAN: 15.9, LONGEST: 74 },
  FUMBLE: { ZERO_SHARE: 0.78, RETURNED_MEAN: 9.1, LONGEST: 60 },
} as const;

/**
 * How often NFL coaches went for it on 4th down in 2023-24, outside late-game urgency.
 * In 2024 they went for it on 71% of 4th-and-1s (88% in the opponent's territory), 42% of
 * 4th-and-2s and 30% of 4th-and-3s.
 */
export const FOURTH_DOWN = {
  /** Field zones by line of scrimmage: own 1-29, own 30-44, own 45 to opp 41, opp 40-31, opp 30-11, opp 10-1 */
  ZONE_STARTS: [0, 30, 45, 60, 70, 90],

  /** Go-for-it rate per zone, by yards to go: 1, 2, 3, 4-6, 7+ */
  GO_FOR_IT_RATES: [
    [0.15, 0.05, 0.03, 0.01, 0],
    [0.5, 0.3, 0.15, 0.03, 0.01],
    [0.95, 0.62, 0.5, 0.28, 0.06],
    [0.95, 0.68, 0.55, 0.45, 0.08],
    [0.95, 0.48, 0.35, 0.12, 0.03],
    [0.9, 0.52, 0.4, 0.2, 0.05],
  ],
} as const;
