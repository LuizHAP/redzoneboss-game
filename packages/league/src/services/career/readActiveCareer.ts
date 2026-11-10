import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, sql } from 'drizzle-orm';

import type { ActiveCareer } from './types';
import { isMarkHeld } from '../fastForward/fastForwardMark/fastForwardMark';
import type { FastForwardMark } from '../fastForward/types';

// A career's current season is its latest one.
export async function readActiveCareer(db: Database, userId: string): Promise<ActiveCareer | null> {
  const [career] = await db
    .select({
      id: careers.id,
      teamId: careers.teamId,
      seasonId: seasons.id,
      mark: careers.fastForward,
      dismissed: sql<boolean>`exists (select 1 from career_dismissals d where d.career_id = ${careers.id} and d.resolved_at is null)`,
    })
    .from(careers)
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(and(eq(careers.userId, userId), eq(careers.status, 'active')))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (career === undefined) return null;
  const { mark, dismissed, ...rest } = career;
  const active: ActiveCareer = dismissed ? { ...rest, dismissed: true } : rest;
  return isMarkHeld(mark as FastForwardMark | null, new Date())
    ? { ...active, fastForwarding: true }
    : active;
}
