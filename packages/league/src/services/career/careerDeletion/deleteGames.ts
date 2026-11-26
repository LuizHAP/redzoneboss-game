import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteGames(tx: Database, scope: CareerScope): Promise<void> {
  await tx.delete(games).where(inArray(games.seasonId, scope.seasonIds));
}
