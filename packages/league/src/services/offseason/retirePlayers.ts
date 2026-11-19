import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';

import type { PlayerChange } from '../../domains/offseason/planOffseason/types';

export async function retirePlayers(
  tx: Database,
  careerId: string,
  changes: PlayerChange[]
): Promise<void> {
  const retirees = changes.filter((change) => change.retires).map((change) => change.player);
  if (retirees.length === 0) return;
  await tx
    .update(careerPlayers)
    .set({ status: 'retired', teamId: null, isStarter: false, depthChartPosition: null })
    .where(
      and(
        eq(careerPlayers.careerId, careerId),
        inArray(
          careerPlayers.playerId,
          retirees.map((r) => r.playerId)
        )
      )
    );
}
