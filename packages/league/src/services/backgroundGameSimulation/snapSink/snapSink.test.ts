import { games, plays } from '@endzone/database/schema/schema';
import {
  createSnapSink,
  flushSnapSink,
} from '@endzone/league/services/backgroundGameSimulation/snapSink/snapSink';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { asc, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { describe, expect, it } from 'vitest';

async function firstGame(db: Awaited<ReturnType<typeof initTestDatabase>>) {
  return (await db.select().from(games).limit(1))[0]!;
}

function playRow(gameId: string, teamId: string, description: string) {
  return {
    id: uuidv4(),
    gameId,
    quarter: 4,
    time: '0:10',
    down: 1,
    distance: 10,
    yardLine: 30,
    playType: 'run' as const,
    result: 'gain',
    yardsGained: 4,
    description,
    teamId,
    isScoring: false,
  };
}

describe('a snap sink', () => {
  it('writes nothing until it is flushed', async () => {
    const db = await initTestDatabase();
    const game = await firstGame(db);

    const sink = createSnapSink(game.id);
    sink.writes.push({ kind: 'play', row: playRow(game.id, game.homeTeamId, 'Run') });

    expect(await db.select().from(plays).where(eq(plays.gameId, game.id))).toEqual([]);
  });

  it('writes its plays in order, the game row, and finalizes the game, in one go', async () => {
    const db = await initTestDatabase();
    const game = await firstGame(db);
    const sink = createSnapSink(game.id);
    sink.writes.push({ kind: 'play', row: playRow(game.id, game.homeTeamId, 'First') });
    sink.writes.push({ kind: 'play', row: playRow(game.id, game.homeTeamId, 'Second') });
    sink.writes.push({ kind: 'complete', finalScore: { home: 24, away: 17 } });
    sink.writes.push({
      kind: 'game',
      row: {
        homeScore: 24,
        awayScore: 17,
        quarter: 4,
        timeRemaining: '0:00',
        status: 'completed',
        updatedAt: new Date().toISOString(),
      },
    });

    await db.transaction((tx) => flushSnapSink(tx, sink));

    const saved = await db
      .select({ description: plays.description })
      .from(plays)
      .where(eq(plays.gameId, game.id))
      .orderBy(asc(plays.sequence));
    expect(saved.map((play) => play.description)).toEqual(['First', 'Second']);
    const [after] = await db.select().from(games).where(eq(games.id, game.id));
    expect(after).toMatchObject({ status: 'completed', homeScore: 24, awayScore: 17 });
  });

  it('leaves nothing behind when the transaction fails', async () => {
    const db = await initTestDatabase();
    const game = await firstGame(db);
    const sink = createSnapSink(game.id);
    sink.writes.push({ kind: 'play', row: playRow(game.id, game.homeTeamId, 'Lost') });

    await expect(
      db.transaction(async (tx) => {
        await flushSnapSink(tx, sink);
        throw new Error('server went away');
      })
    ).rejects.toThrow('server went away');

    expect(await db.select().from(plays).where(eq(plays.gameId, game.id))).toEqual([]);
  });
});
