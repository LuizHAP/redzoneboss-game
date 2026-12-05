import { games, liveGames } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';

import { parseSituation } from './situation';
import type { LiveGameRecord, LiveRosters, Situation } from './types';
import type { Transaction } from '../../../repositories/game/iGameRepository';

// The game's row lock is what keeps two requests for the same game, on any server, from playing at
// once. It is taken on `games` because a game has no `live_games` row to lock before its kickoff.
export async function lockLiveGame(
  tx: Transaction,
  gameId: string
): Promise<LiveGameRecord | null> {
  await tx.select({ id: games.id }).from(games).where(eq(games.id, gameId)).for('update');
  // The rosters were read before the lock; the jsonb is large, so it is not read twice.
  const [row] = await tx
    .select({ snap: liveGames.snap, situation: liveGames.situation, answer: liveGames.answer })
    .from(liveGames)
    .where(eq(liveGames.gameId, gameId));
  if (row === undefined) return null;
  return { snap: row.snap, situation: parseSituation(row.situation), answer: row.answer };
}

export async function saveLiveGame(
  tx: Transaction,
  gameId: string,
  snap: number,
  situation: Situation,
  answer: unknown,
  rosters?: LiveRosters
): Promise<void> {
  const values = { snap, situation, answer, updatedAt: new Date().toISOString() };
  const withRosters = rosters === undefined ? values : { ...values, rosters };
  await tx
    .insert(liveGames)
    .values({ gameId, ...withRosters })
    .onConflictDoUpdate({ target: liveGames.gameId, set: withRosters });
}

export async function saveSituation(
  tx: Transaction,
  gameId: string,
  situation: Situation
): Promise<void> {
  await tx
    .update(liveGames)
    .set({ situation, updatedAt: new Date().toISOString() })
    .where(eq(liveGames.gameId, gameId));
}
