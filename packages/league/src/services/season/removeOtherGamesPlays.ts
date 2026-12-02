import { careers } from '@endzone/database/schema/careers';
import { games, plays } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, lte, notInArray } from 'drizzle-orm';

// A career keeps the play-by-play of its own team's games only: everything the standings show of
// the others was saved when each of them ended. Every finished week up to this one, since a player
// can leave a week without advancing it.
export async function removeOtherGamesPlays(
  db: Database,
  careerId: string,
  seasonId: string,
  week: number,
  keepTeamIds?: string[]
): Promise<void> {
  const [career] = await db
    .select({ teamId: careers.teamId })
    .from(careers)
    .where(eq(careers.id, careerId))
    .limit(1);
  if (career === undefined) {
    return;
  }
  const kept = keepTeamIds ?? [career.teamId];
  const others = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        lte(games.week, week),
        eq(games.status, 'completed'),
        notInArray(games.homeTeamId, kept),
        notInArray(games.awayTeamId, kept)
      )
    );
  const ids = others.map((game) => game.id);
  if (ids.length === 0) {
    return;
  }
  await db.delete(plays).where(inArray(plays.gameId, ids));
  await db.delete(decidedPlays).where(inArray(decidedPlays.gameId, ids));
}
