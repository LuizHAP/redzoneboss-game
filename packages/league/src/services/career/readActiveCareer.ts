import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq } from 'drizzle-orm';

import type { ActiveCareer } from './types';

// A career's current season is its latest one.
export async function readActiveCareer(db: Database, userId: string): Promise<ActiveCareer | null> {
  const [career] = await db
    .select({ id: careers.id, teamId: careers.teamId, seasonId: seasons.id })
    .from(careers)
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(and(eq(careers.userId, userId), eq(careers.status, 'active')))
    .orderBy(desc(seasons.year))
    .limit(1);
  return career ?? null;
}
