import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { PlayoffFinish } from '@endzone/shared/types/season';
import { and, eq, inArray } from 'drizzle-orm';

export async function recordFinishes(
  tx: Database,
  seasonId: string,
  teamIds: string[],
  finish: PlayoffFinish
): Promise<void> {
  if (teamIds.length === 0) return;
  await tx
    .update(teamStats)
    .set({ playoffFinish: finish, updatedAt: new Date().toISOString() })
    .where(and(eq(teamStats.seasonId, seasonId), inArray(teamStats.teamId, teamIds)));
}
