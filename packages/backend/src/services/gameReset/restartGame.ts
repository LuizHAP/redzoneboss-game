import { and, eq, ne } from 'drizzle-orm';

import type { RestartGameResult } from './types';

import { getDatabase, type Database } from '@/db/connection';
import { games, plays, teamGameStats } from '@/db/schema/schema';
import { withGameLock } from '@/services/gameLock/gameLock';

/**
 * Puts a game not yet finished back to its kickoff, after any play of it still in flight. A
 * finished game is refused untouched: its result is already in the standings and the players'
 * season stats, which a restart can't take back.
 */
export function restartGame(
  gameId: string,
  forgetLiveGame: (gameId: string) => void,
  database: Database | null = getDatabase()
): Promise<RestartGameResult> {
  if (!database) throw new Error('Database not initialized');

  return withGameLock(gameId, async () => {
    const result = await database.transaction(async (tx): Promise<RestartGameResult> => {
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
        .where(and(eq(games.id, gameId), ne(games.status, 'completed')))
        .returning({ id: games.id });

      if (restarted.length === 0) {
        const found = await tx.select({ id: games.id }).from(games).where(eq(games.id, gameId));
        return found.length > 0 ? 'finished' : 'not_found';
      }

      await tx.delete(plays).where(eq(plays.gameId, gameId));
      await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
      return 'restarted';
    });

    if (result === 'restarted') forgetLiveGame(gameId);
    return result;
  });
}
