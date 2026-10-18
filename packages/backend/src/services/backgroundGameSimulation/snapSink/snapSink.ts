import { games, plays } from '@endzone/database/schema/schema';
import type { Transaction } from '@endzone/league/repositories/game/iGameRepository';
import { finalizeGame } from '@endzone/league/services/gameFinalization/gameFinalization';
import { eq } from 'drizzle-orm';

import type { SnapSink } from './types';

export function createSnapSink(gameId: string): SnapSink {
  return { gameId, writes: [] };
}

// Writes go out in the order the play code made them: a finalized game is skipped by a later
// finalization, so completing before or after the game row update is not interchangeable.
export async function flushSnapSink(tx: Transaction, sink: SnapSink): Promise<void> {
  for (const write of sink.writes) {
    if (write.kind === 'play') {
      await tx.insert(plays).values(write.row);
    } else if (write.kind === 'game') {
      await tx.update(games).set(write.row).where(eq(games.id, sink.gameId));
    } else {
      await finalizeGame(sink.gameId, write.finalScore, tx);
    }
  }
  sink.writes = [];
}
