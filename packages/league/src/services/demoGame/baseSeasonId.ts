import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { desc, isNull } from 'drizzle-orm';

export async function baseSeasonId(db: Database): Promise<string> {
  const [season] = await db
    .select({ id: seasons.id })
    .from(seasons)
    .where(isNull(seasons.careerId))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (season === undefined) throw new Error('The database has no base season');
  return season.id;
}
