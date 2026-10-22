import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { desc, isNull } from 'drizzle-orm';

import type { BaseSeason } from './types';

// The league's own season (no career), whose schedule every career copies.
export async function readBaseSeason(db: Database): Promise<BaseSeason> {
  const [season] = await db
    .select({
      id: seasons.id,
      year: seasons.year,
      name: seasons.name,
      totalWeeks: seasons.totalWeeks,
    })
    .from(seasons)
    .where(isNull(seasons.careerId))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (season === undefined) {
    throw new Error('The league has no base season to copy');
  }
  return season;
}
