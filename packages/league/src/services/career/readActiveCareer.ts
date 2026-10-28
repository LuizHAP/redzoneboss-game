import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq } from 'drizzle-orm';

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
    })
    .from(careers)
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(and(eq(careers.userId, userId), eq(careers.status, 'active')))
    .orderBy(desc(seasons.year))
    .limit(1);
  if (career === undefined) return null;
  const { mark, ...active } = career;
  return isMarkHeld(mark as FastForwardMark | null, new Date())
    ? { ...active, fastForwarding: true }
    : active;
}
