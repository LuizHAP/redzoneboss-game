import { leagueNews } from '@endzone/database/schema/leagueNews';
import type { Database } from '@endzone/database/types';
import { and, eq, gte, sql } from 'drizzle-orm';

export async function carryHeldNews(
  tx: Database,
  args: { completedSeasonId: string; completedCurrentWeek: number; nextSeasonId: string }
): Promise<number> {
  const moved = await tx
    .update(leagueNews)
    .set({
      seasonId: args.nextSeasonId,
      week: 0,
      dedupeKey: sql`regexp_replace(${leagueNews.dedupeKey}, '^[^:]*:[^:]*:', ${`${args.nextSeasonId}:0:`})`,
    })
    .where(
      and(
        eq(leagueNews.seasonId, args.completedSeasonId),
        eq(leagueNews.type, 'market'),
        gte(leagueNews.week, args.completedCurrentWeek)
      )
    )
    .returning({ id: leagueNews.id });
  return moved.length;
}
