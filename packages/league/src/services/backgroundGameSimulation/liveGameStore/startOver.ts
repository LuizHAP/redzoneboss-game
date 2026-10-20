import { games, plays, teamGameStats } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

/**
 * A game left in progress without a saved situation (played before situations were saved) cannot
 * be continued, so it goes back to its kickoff, once. Nothing of it was counted yet: results and
 * season stats are written when a game ends.
 */
export async function startOverWithoutSituation(db: Database, gameId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const restarted = await tx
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
      .where(and(eq(games.id, gameId), eq(games.status, 'in_progress')))
      .returning({ id: games.id });
    if (restarted.length === 0) return;
    await tx.delete(plays).where(eq(plays.gameId, gameId));
    await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
  });
}
