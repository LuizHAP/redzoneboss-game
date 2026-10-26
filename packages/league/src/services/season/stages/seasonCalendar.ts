import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull, max } from 'drizzle-orm';

// The regular season's last scheduled week and date, which the playoff weeks are counted from.
export async function regularSeasonEnd(
  tx: Database,
  seasonId: string
): Promise<{ week: number; date: string }> {
  const [last] = await tx
    .select({ week: max(games.week), date: max(games.scheduledDate) })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNull(games.playoffRound)));
  return { week: last?.week ?? 0, date: last?.date ?? new Date().toISOString() };
}
