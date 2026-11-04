export const APP_NAME = 'Redzone Boss';
export const APP_VERSION = '1.0.0';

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

export const SALARY_CAP = {
  TEAM_CAP: 255400000,
  MINIMUM_SPEND: 214650000,
  ROOKIE_MINIMUM: 795000,
  VETERAN_MINIMUM: 1125000,
} as const;

export const PLAYER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  INJURED_RESERVE: 'injured_reserve',
  PRACTICE_SQUAD: 'practice_squad',
  FREE_AGENT: 'free_agent',
  SUSPENDED: 'suspended',
  RETIRED: 'retired',
} as const;

export type PlayerStatusType = (typeof PLAYER_STATUS)[keyof typeof PLAYER_STATUS];
