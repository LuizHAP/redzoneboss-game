import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

export async function readSeasonClock(
  db: Database,
  seasonId: string
): Promise<{ status: string; currentWeek: number | null }> {
  const [row] = await db
    .select({ status: seasons.status, currentWeek: seasons.currentWeek })
    .from(seasons)
    .where(eq(seasons.id, seasonId));
  return { status: row?.status ?? 'regular', currentWeek: row?.currentWeek ?? null };
}
