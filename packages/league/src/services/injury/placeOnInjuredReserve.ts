import { injuries } from '@endzone/database/schema/injuries';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

export async function markInjuredReserve(
  tx: Database,
  careerId: string,
  playerId: string,
  week: number
): Promise<void> {
  await tx
    .update(injuries)
    .set({ irWeek: week })
    .where(
      and(
        eq(injuries.careerId, careerId),
        eq(injuries.playerId, playerId),
        eq(injuries.status, 'open'),
        isNull(injuries.irWeek)
      )
    );
}
