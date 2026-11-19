import type { PotentialGrade } from '@endzone/shared/types/draft';

import { POSITION_ADJUST, POTENTIAL_BONUS } from './weights';

export interface ValuedProspect {
  position: string;
  rangeLow: number;
  rangeHigh: number;
  potential: PotentialGrade;
}

export function prospectValue(prospect: ValuedProspect): number {
  const midpoint = (prospect.rangeLow + prospect.rangeHigh) / 2;
  return midpoint + POTENTIAL_BONUS[prospect.potential] + (POSITION_ADJUST[prospect.position] ?? 0);
}
