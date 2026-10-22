import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import type { RosterScope } from './types';

export async function rosterScopeOfSeason(db: Database, seasonId: string): Promise<RosterScope> {
  const [season] = await db
    .select({ careerId: seasons.careerId })
    .from(seasons)
    .where(eq(seasons.id, seasonId))
    .limit(1);
  return { careerId: season?.careerId ?? null };
}
