import type { NewsImportance } from '@endzone/shared/types/news';

import { IMPORTANCE_2_FROM, IMPORTANCE_3_FROM, QUARTERBACK_STEP } from '../marketNewsThresholds';

export function marketRating(position: string, overall: number): number {
  return position === 'QB' ? overall + QUARTERBACK_STEP : overall;
}

export function marketImportance(rating: number): NewsImportance {
  if (rating >= IMPORTANCE_3_FROM) return 3;
  return rating >= IMPORTANCE_2_FROM ? 2 : 1;
}
