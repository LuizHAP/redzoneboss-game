import { decidedPlays, games, seasons } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

import { NotFoundError } from '../../errors/apiError';

/** A watched game, its decided plays in order and how many of them are shown. */
export async function watchedGameRows(db: Database, gameId: string, lock: boolean) {
  const [game] = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  if (game === undefined) throw NotFoundError(`Game ${gameId} not found`);
  if (lock) {
    await db
      .select({ id: seasons.id })
      .from(seasons)
      .where(eq(seasons.id, game.seasonId))
      .for('update');
  }
  const rows = await db
    .select()
    .from(decidedPlays)
    .where(eq(decidedPlays.gameId, gameId))
    .orderBy(asc(decidedPlays.ordinal));
  const shown = rows.filter((row) => row.revealed).length;
  return { game, rows, shown, week: { seasonId: game.seasonId, week: game.week } };
}
