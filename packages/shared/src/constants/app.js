import path from 'node:path';
import fs from 'node:fs';
export const APP_NAME = 'Redzone Boss';
export const APP_VERSION = '1.0.0';
const DEFAULT_API_PORT = 3001;
const PORT_FILE = '.endzone-port';
function getApiUrl() {
    if (typeof process !== 'undefined' && process.env?.API_URL) {
        return process.env.API_URL;
    }
    try {
        const portFilePath = path.resolve(PORT_FILE);
        if (fs.existsSync(portFilePath)) {
            const content = fs.readFileSync(portFilePath, 'utf-8').trim();
            const port = Number.parseInt(content, 10);
            if (!Number.isNaN(port)) {
                return `http://localhost:${port}/api`;
            }
        }
    }
    catch {
        // Ignore errors
    }
    return `http://localhost:${DEFAULT_API_PORT}/api`;
}
export const API_BASE_URL = getApiUrl();
export const GAME_CONFIG = {
    QUARTERS: 4,
    QUARTER_LENGTH_MINUTES: 15,
    TIMEOUT_COUNT: 3,
    DOWNS_PER_SERIES: 4,
    YARDS_FOR_FIRST_DOWN: 10,
};
export const ROSTER_LIMITS = {
    ACTIVE_ROSTER: 53,
    PRACTICE_SQUAD: 16,
    INJURED_RESERVE: 999,
};
export const SALARY_CAP = {
    TEAM_CAP: 255400000,
    MINIMUM_SPEND: 214650000,
    ROOKIE_MINIMUM: 795000,
    VETERAN_MINIMUM: 1125000,
};
export const PLAYER_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    INJURED_RESERVE: 'injured_reserve',
    PRACTICE_SQUAD: 'practice_squad',
    FREE_AGENT: 'free_agent',
    SUSPENDED: 'suspended',
};
//# sourceMappingURL=app.js.map