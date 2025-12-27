export const APP_NAME = 'Endzone Simulator';
export const APP_VERSION = '1.0.0';

// API URL - works in both Vite (browser) and Node environments
// Note: In Vite environments, VITE_API_URL is replaced at build time
// In Node environments, use process.env.API_URL
const getApiUrl = (): string => {
  // Check for Node environment variable first
  if (typeof process !== 'undefined' && process.env?.API_URL) {
    return process.env.API_URL;
  }
  // Default fallback - Vite will replace this via define in vite.config.ts if needed
  return 'http://localhost:3001/api';
};

export const API_BASE_URL = getApiUrl();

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
