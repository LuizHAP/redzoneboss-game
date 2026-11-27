import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';

export async function activatePlayers(
  tx: Database,
  careerId: string,
  playerIds: string[]
): Promise<void> {
  if (playerIds.length === 0) return;
  await tx
    .update(careerPlayers)
    .set({ status: 'active' })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, playerIds)));
}
