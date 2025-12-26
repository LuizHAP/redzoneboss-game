export const APP_NAME = 'Endzone Simulator';
export const APP_VERSION = '1.0.0';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export const GAME_CONFIG = {
  QUARTERS: 4,
  QUARTER_LENGTH_MINUTES: 15,
  TIMEOUT_COUNT: 3,
  DOWNS_PER_SERIES: 4,
  YARDS_FOR_FIRST_DOWN: 10,
} as const;

export const ROSTER_LIMITS = {
  ACTIVE_ROSTER: 53,
  PRACTICE_SQUAD: 16,
  INJURED_RESERVE: 999,
} as const;
