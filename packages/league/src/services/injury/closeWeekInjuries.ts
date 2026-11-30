import { injuries } from '@endzone/database/schema/injuries';
import type { Database } from '@endzone/database/types';
import { and, eq, lt, sql } from 'drizzle-orm';

// One week comes off each open injury per closed week; counted_week makes a second close of the
// same week a no-op, and the week an injury happened in is not counted.
export async function closeWeekInjuries(
  tx: Database,
  careerId: string,
  week: number
): Promise<{ counted: number; healed: number }> {
  const counted = await tx
    .update(injuries)
    .set({
      weeksLeft: sql`${injuries.weeksLeft} - 1`,
      countedWeek: week,
      status: sql`case when ${injuries.weeksLeft} - 1 <= 0 then 'healed' else 'open' end`,
    })
    .where(
      and(
        eq(injuries.careerId, careerId),
        eq(injuries.status, 'open'),
        eq(injuries.seasonEnding, false),
        lt(injuries.week, week),
        lt(injuries.countedWeek, week)
      )
    )
    .returning({ status: injuries.status });
  return {
    counted: counted.length,
    healed: counted.filter((row) => row.status === 'healed').length,
  };
}
