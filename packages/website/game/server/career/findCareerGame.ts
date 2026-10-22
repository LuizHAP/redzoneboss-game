import 'server-only';

import { games, type Game } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { and, eq, getTableColumns } from 'drizzle-orm';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

// A game exists for a player only in a season of their active career.
export async function findCareerGame(
  player: VerifiedPlayer,
  gameId: string
): Promise<Game | undefined> {
  if (player.career === null) {
    return undefined;
  }
  const [game] = await getDatabase()
    .select(getTableColumns(games))
    .from(games)
    .innerJoin(seasons, eq(seasons.id, games.seasonId))
    .where(and(eq(games.id, gameId), eq(seasons.careerId, player.career.id)))
    .limit(1);
  return game;
}
