import { decidedPlays, games, type NewDecidedPlay } from '@endzone/database/schema/schema';
import type { Transaction } from '@endzone/league/repositories/game/iGameRepository';
import { and, eq, inArray } from 'drizzle-orm';

// A week is a few thousand rows, past what one statement takes as parameters.
const ROWS_PER_INSERT = 500;

/**
 * A decided game goes in progress at once: the Central's instant simulation skips it, and the
 * week waits for its reveal. A game that left `scheduled` since it was decided keeps its own plays.
 */
export async function saveDecidedPlays(tx: Transaction, decided: NewDecidedPlay[]): Promise<void> {
  const gameIds = [...new Set(decided.map((play) => play.gameId))];
  if (gameIds.length === 0) return;
  const started = await tx
    .update(games)
    .set({
      status: 'in_progress',
      quarter: 1,
      timeRemaining: '15:00',
      updatedAt: new Date().toISOString(),
    })
    .where(and(inArray(games.id, gameIds), eq(games.status, 'scheduled')))
    .returning({ id: games.id });
  const startedIds = new Set(started.map((game) => game.id));
  const rows = decided.filter((play) => startedIds.has(play.gameId));
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    await tx
      .insert(decidedPlays)
      .values(rows.slice(start, start + ROWS_PER_INSERT))
      .onConflictDoNothing();
  }
}
