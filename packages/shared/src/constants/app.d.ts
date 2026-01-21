export declare const APP_NAME = "Redzone Boss";
export declare const APP_VERSION = "1.0.0";
export declare const API_BASE_URL: string;
export declare const GAME_CONFIG: {
    readonly QUARTERS: 4;
    readonly QUARTER_LENGTH_MINUTES: 15;
    readonly TIMEOUT_COUNT: 3;
    readonly DOWNS_PER_SERIES: 4;
    readonly YARDS_FOR_FIRST_DOWN: 10;
};
export declare const ROSTER_LIMITS: {
    readonly ACTIVE_ROSTER: 53;
    readonly PRACTICE_SQUAD: 16;
    readonly INJURED_RESERVE: 999;
};
export declare const SALARY_CAP: {
    readonly TEAM_CAP: 255400000;
    readonly MINIMUM_SPEND: 214650000;
    readonly ROOKIE_MINIMUM: 795000;
    readonly VETERAN_MINIMUM: 1125000;
};
export declare const PLAYER_STATUS: {
    readonly ACTIVE: "active";
    readonly INACTIVE: "inactive";
    readonly INJURED_RESERVE: "injured_reserve";
    readonly PRACTICE_SQUAD: "practice_squad";
    readonly FREE_AGENT: "free_agent";
    readonly SUSPENDED: "suspended";
};
export type PlayerStatusType = typeof PLAYER_STATUS[keyof typeof PLAYER_STATUS];
//# sourceMappingURL=app.d.ts.map