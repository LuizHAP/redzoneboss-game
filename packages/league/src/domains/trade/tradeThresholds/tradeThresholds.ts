export const TRADE_DEADLINE_WEEK = 9;
export const MAX_PLAYERS_PER_SIDE = 10;

export const VALUE_BASE_OVERALL = 50;
export const YOUTH_AGE = 25;
export const YOUTH_BONUS = 1.15;
export const CONTRACT_WEIGHT = 0.5;
export const CONTRACT_MIN = 0.5;
export const CONTRACT_MAX = 1.5;
export const NEED_BONUS = { week1: 1.4, starter: 1.2 } as const;
export const DEPTH_DISCOUNT = 0.75;

// The AI wants to win a trade: what it receives must beat what it gives by this margin.
export const ACCEPT_MARGIN = 1.1;
export const CLOSE_RATIO = 0.8;

export const AI_PROPOSES_CHANCE = 0.15;
export const AI_MAX_PROPOSALS_PER_WEEK = 3;
