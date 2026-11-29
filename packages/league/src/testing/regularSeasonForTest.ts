import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

type RegularGame = typeof games.$inferSelect;

// Completes every regular game of the season with the score the caller gives it.
export async function playRegularSeasonForTest(
  db: Database,
  seasonId: string,
  score: (game: RegularGame) => { homeScore: number; awayScore: number }
): Promise<void> {
  const rows = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNull(games.playoffRound)));
  for (const game of rows) {
    await db
      .update(games)
      .set({ status: 'completed', ...score(game) })
      .where(eq(games.id, game.id));
  }
}
