export const APP_NAME = 'Redzone Boss';
export const APP_VERSION = '1.0.0';

const DEFAULT_API_PORT = 3001;

let cachedApiUrl: string | null = null;

export function getApiUrl(): string {
  if (cachedApiUrl) {
    return cachedApiUrl;
  }

  const processEnv =
    typeof process !== 'undefined' ? (process as { env?: Record<string, string> }).env : undefined;
  if (processEnv?.API_URL) {
    cachedApiUrl = processEnv.API_URL;
    return cachedApiUrl;
  }

  const viteEnv = (import.meta as { env?: Record<string, string> }).env;
  if (viteEnv?.VITE_API_URL) {
    cachedApiUrl = viteEnv.VITE_API_URL;
    return cachedApiUrl;
  }

  if (typeof require !== 'undefined') {
    try {
      const fs = require('node:fs');
      const path = require('node:path');
      const portFilePath = path.resolve('.endzone-port');
      if (fs.existsSync(portFilePath)) {
        const content = fs.readFileSync(portFilePath, 'utf-8').trim();
        const port = Number.parseInt(content, 10);
        if (!Number.isNaN(port)) {
          cachedApiUrl = `http://localhost:${port}/api`;
          return cachedApiUrl;
        }
      }
    } catch {
      // Ignore errors
    }
  }

  cachedApiUrl = `http://localhost:${DEFAULT_API_PORT}/api`;
  return cachedApiUrl;
}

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
} as const;

export type PlayerStatusType = (typeof PLAYER_STATUS)[keyof typeof PLAYER_STATUS];
