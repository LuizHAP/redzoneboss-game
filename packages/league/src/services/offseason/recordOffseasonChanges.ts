import { offseasonPlayerChanges } from '@endzone/database/schema/offseasonPlayerChanges';
import type { Database } from '@endzone/database/types';

import type { PlayerChange } from '../../domains/offseason/planOffseason/types';

const BATCH = 1000;

export async function recordOffseasonChanges(
  tx: Database,
  seasonId: string,
  changes: PlayerChange[],
  rookieOf: Map<string, string>
): Promise<void> {
  const rows = changes.map((change) => ({
    seasonId,
    playerId: change.player.playerId,
    teamId: change.player.teamId,
    age: change.age,
    ratingBefore: change.player.rating,
    ratingAfter: change.ratingAfter,
    retired: change.retires,
    replacedBy: rookieOf.get(change.player.playerId) ?? null,
  }));
  for (let start = 0; start < rows.length; start += BATCH) {
    await tx.insert(offseasonPlayerChanges).values(rows.slice(start, start + BATCH));
  }
}
