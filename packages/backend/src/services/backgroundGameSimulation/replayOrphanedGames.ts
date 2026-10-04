import { and, eq } from 'drizzle-orm';

import { getDatabase } from '@/db/connection';
import { games, plays, teamGameStats } from '@/db/schema/schema';
import { simulateGameQuick } from '@/simulation/simulationService';

/**
 * Replays from kickoff every game of the week left in progress with nothing running it.
 * Background workers only live in memory, so a server restart orphans their games, and
 * advance-week refuses the week while any game is in progress.
 *
 * Season records and player stats are only written when a game ends, so clearing the
 * partial plays and score is enough to start the game over.
 */
export async function replayOrphanedGames(
  week: number,
  seasonId: string,
  isRunning: (gameId: string) => boolean
): Promise<void> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  const inProgress = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(eq(games.seasonId, seasonId), eq(games.week, week), eq(games.status, 'in_progress'))
    );

  for (const { id } of inProgress.filter((game) => !isRunning(game.id))) {
    await db.delete(plays).where(eq(plays.gameId, id));
    await db.delete(teamGameStats).where(eq(teamGameStats.gameId, id));
    await db
      .update(games)
      .set({
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        quarter: 0,
        timeRemaining: '15:00',
        possession: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, id));

    await simulateGameQuick(id);
  }
}
