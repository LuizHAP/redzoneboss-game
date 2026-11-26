import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { playerAttributes } from '@endzone/database/schema/playerAttributes';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deletePlayerRows(tx: Database, scope: CareerScope): Promise<void> {
  const rookies = tx
    .select({ id: players.id })
    .from(players)
    .where(inArray(players.careerId, scope.careerIds));
  await tx.delete(careerPlayers).where(inArray(careerPlayers.careerId, scope.careerIds));
  await tx.delete(playerAttributes).where(inArray(playerAttributes.playerId, rookies));
  await tx.delete(players).where(inArray(players.careerId, scope.careerIds));
}
