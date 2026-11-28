import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { runAiMarket } from './runAiMarket';

// The weekly close: the other teams of the career sign free agents, once per season week.
export async function runWeekMarket(tx: Database, seasonId: string, week: number): Promise<number> {
  const [season] = await tx.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season || season.careerId === null) return 0;
  const [career] = await tx.select().from(careers).where(eq(careers.id, season.careerId)).limit(1);
  if (!career || career.status !== 'active') return 0;
  return runAiMarket(tx, career.id, career.teamId, `${seasonId}:${week}`, {
    seasonId,
    week,
  });
}
