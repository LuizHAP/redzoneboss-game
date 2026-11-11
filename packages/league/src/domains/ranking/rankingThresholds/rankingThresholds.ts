export const POINTS = {
  WIN: 10,
  TIE: 5,
  LOSS: 0,
  /** One bonus point per rating point the opponent is above the team */
  BONUS_PER_RATING_POINT: 1,
  WIN_BONUS_CAP: 10,
  TIE_BONUS_CAP: 5,
  PLAYOFF_MULTIPLIER: 2,
} as const;

export const BOARD_SIZE = 100;
