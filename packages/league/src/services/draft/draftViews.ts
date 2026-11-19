import type { DraftProspect } from '@endzone/database/schema/draftProspects';
import type { BoardProspect, DraftedProspect } from '@endzone/shared/types/draft';

import { slotContract } from '../../domains/draft/slotScale/slotContract';

export function toBoardProspect(row: DraftProspect): BoardProspect {
  return {
    id: row.id,
    name: `${row.firstName} ${row.lastName}`,
    position: row.position,
    age: row.age,
    college: row.college,
    rangeLow: row.rangeLow,
    rangeHigh: row.rangeHigh,
    potential: row.potential,
    rank: row.rank,
  };
}

export function toDraftedProspect(row: DraftProspect, overall: number): DraftedProspect {
  const { salary, years } = slotContract(overall);
  return { ...toBoardProspect(row), overall: row.overallRating, salary, years };
}
