export const POSITION_COUNTS: Record<string, number> = {
  QB: 14,
  RB: 20,
  FB: 2,
  WR: 36,
  TE: 18,
  LT: 10,
  LG: 9,
  C: 7,
  RG: 9,
  RT: 10,
  DE: 22,
  DT: 20,
  NT: 3,
  OLB: 18,
  ILB: 10,
  MLB: 3,
  CB: 27,
  FS: 7,
  SS: 7,
  K: 3,
  P: 3,
  LS: 2,
};

export const CLASS_SIZE = Object.values(POSITION_COUNTS).reduce((sum, count) => sum + count, 0);

export const RATING_MEAN = 58;
export const RATING_SPREAD = 7;
export const RATING_MIN = 45;
export const RATING_MAX = 78;
export const RANGE_WIDTH = 8;
export const MIN_AGE = 21;
export const MAX_AGE = 23;

export const GRADE_SHARES = [
  ['A+', 0.05],
  ['A', 0.1],
  ['B+', 0.15],
  ['B', 0.25],
  ['C+', 0.2],
  ['C', 0.15],
  ['D', 0.1],
] as const;
