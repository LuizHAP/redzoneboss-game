import { games, plays, teamGameStats } from '@endzone/database/schema/games';
import { decidedPlays, liveGames } from '@endzone/database/schema/liveGames';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteLiveAndPlayRows(tx: Database, scope: CareerScope): Promise<void> {
  const gameIds = tx
    .select({ id: games.id })
    .from(games)
    .where(inArray(games.seasonId, scope.seasonIds));
  await tx.delete(decidedPlays).where(inArray(decidedPlays.gameId, gameIds));
  await tx.delete(liveGames).where(inArray(liveGames.gameId, gameIds));
  await tx.delete(plays).where(inArray(plays.gameId, gameIds));
  await tx.delete(teamGameStats).where(inArray(teamGameStats.gameId, gameIds));
}
