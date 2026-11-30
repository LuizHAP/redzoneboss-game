import { games, plays } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';

import type { SnapSink } from './types';
import type { Transaction } from '../../../repositories/game/iGameRepository';
import { finalizeGame } from '../../gameFinalization/gameFinalization';
import { recordGameInjuries } from '../../injury/recordGameInjuries';

export function createSnapSink(gameId: string): SnapSink {
  return { gameId, writes: [] };
}

const ROWS_PER_INSERT = 500;

// The plays go first, in order and in batches: a game's finalization reads them. Then the other
// writes in the order the play code made them, since a finalized game is skipped by a later
// finalization, and of game row updates next to each other only the last one.
export async function flushSnapSink(tx: Transaction, sink: SnapSink): Promise<void> {
  const writes = sink.writes;
  sink.writes = [];
  const rows = writes.flatMap((write) => (write.kind === 'play' ? [write.row] : []));
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    await tx.insert(plays).values(rows.slice(start, start + ROWS_PER_INSERT));
  }
  const others = writes.filter((write) => write.kind !== 'play');
  for (let index = 0; index < others.length; index++) {
    const write = others[index]!;
    if (write.kind === 'game') {
      if (others[index + 1]?.kind !== 'game') {
        await tx.update(games).set(write.row).where(eq(games.id, sink.gameId));
      }
    } else if (write.kind === 'complete') {
      await finalizeGame(sink.gameId, write.finalScore, tx);
      await recordGameInjuries(tx, sink.gameId, write.injuries ?? []);
    }
  }
}
