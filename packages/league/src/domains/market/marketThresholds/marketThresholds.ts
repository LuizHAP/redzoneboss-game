export const MIN_CONTRACT_YEARS = 1;
export const MAX_CONTRACT_YEARS = 5;

export const MINIMUM_ACTIVE = 46;

export const ACCEPT_INTEREST = 55;
export const WARM_INTEREST = 35;

export const INTEREST_WEIGHTS = {
  money: 60,
  years: 10,
  record: 15,
  starter: 15,
} as const;

export const MONEY_FLOOR_RATIO = 0.8;
export const MONEY_SPAN_RATIO = 0.4;
export const YEARS_PENALTY = 5;

export const ASK_BASE_OVERALL = 55;
export const ASK_PER_SQUARE_POINT = 12_000;
export const ASK_ROUNDING = 10_000;
export const UNSIGNED_WEEKLY_DROP = 0.05;
export const UNSIGNED_MAX_DROP = 0.5;

export const POSITION_PRICE: Record<string, number> = {
  QB: 1.5,
  K: 0.3,
  P: 0.3,
  LS: 0.2,
  FB: 0.5,
};

export const STARTERS_BY_POSITION: Record<string, number> = {
  QB: 1,
  RB: 1,
  WR: 3,
  TE: 1,
  LT: 1,
  LG: 1,
  C: 1,
  RG: 1,
  RT: 1,
  DE: 2,
  DT: 2,
  OLB: 2,
  ILB: 1,
  CB: 3,
  FS: 1,
  SS: 1,
  K: 1,
  P: 1,
};

export const AI_ACTS_CHANCE = 0.5;
export const AI_MAX_SIGNINGS_PER_RUN = 2;

export const AI_REQUIRED_POSITIONS = ['K', 'P'] as const;
