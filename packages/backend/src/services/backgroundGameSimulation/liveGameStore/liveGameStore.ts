import { games, liveGames } from '@endzone/database/schema/schema';
import type { Transaction } from '@endzone/league/repositories/game/iGameRepository';
import { eq } from 'drizzle-orm';

import { parseSituation } from './situation';
import type { LiveGameRecord, Situation } from './types';

// The game's row lock is what keeps two requests for the same game, on any server, from playing at
// once. It is taken on `games` because a game has no `live_games` row to lock before its kickoff.
export async function lockLiveGame(
  tx: Transaction,
  gameId: string
): Promise<LiveGameRecord | null> {
  await tx.select({ id: games.id }).from(games).where(eq(games.id, gameId)).for('update');
  const [row] = await tx.select().from(liveGames).where(eq(liveGames.gameId, gameId));
  if (row === undefined) return null;
  return { snap: row.snap, situation: parseSituation(row.situation), answer: row.answer };
}

export async function saveLiveGame(
  tx: Transaction,
  gameId: string,
  snap: number,
  situation: Situation,
  answer: unknown
): Promise<void> {
  const values = { snap, situation, answer, updatedAt: new Date().toISOString() };
  await tx
    .insert(liveGames)
    .values({ gameId, ...values })
    .onConflictDoUpdate({ target: liveGames.gameId, set: values });
}
