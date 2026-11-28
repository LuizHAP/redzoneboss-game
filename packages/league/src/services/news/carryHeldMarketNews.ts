import type { Season } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';

import { carryHeldNews } from '../../repositories/news/carryHeldNews';

export async function carryHeldMarketNews(
  tx: Database,
  completed: Season,
  nextSeasonId: string
): Promise<number> {
  if (completed.currentWeek === null) return 0;
  return carryHeldNews(tx, {
    completedSeasonId: completed.id,
    completedCurrentWeek: completed.currentWeek,
    nextSeasonId,
  });
}
