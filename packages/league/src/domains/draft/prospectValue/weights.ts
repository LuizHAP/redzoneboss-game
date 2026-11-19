import type { PotentialGrade } from '@endzone/shared/types/draft';

export const POTENTIAL_BONUS: Record<PotentialGrade, number> = {
  'A+': 6,
  A: 4,
  'B+': 2,
  B: 1,
  'C+': 0,
  C: -1,
  D: -3,
};

export const POSITION_ADJUST: Record<string, number> = {
  QB: 3,
  K: -12,
  P: -12,
  LS: -14,
  FB: -8,
  NT: -4,
};
