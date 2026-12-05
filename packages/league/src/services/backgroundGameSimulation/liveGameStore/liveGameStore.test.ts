import { games } from '@endzone/database/schema/schema';
import {
  lockLiveGame,
  saveLiveGame,
  saveSituation,
} from '@endzone/league/services/backgroundGameSimulation/liveGameStore/liveGameStore';
import { toSituation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/situation';
import { createWorker } from '@endzone/league/services/backgroundGameSimulation/workerUtils';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

describe('the live game store', () => {
  it('reads nothing for a game that never kicked off', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;

    const record = await db.transaction((tx) => lockLiveGame(tx, gameId));

    expect(record).toBeNull();
  });

  // Before its kickoff a game has no live_games row: locking only that row locked nothing, and two
  // kickoffs at once on a real Postgres both played. Tests share one PGlite connection, so the lock
  // is read from pg_locks instead of raced.
  it('locks the game itself, even before its first change', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;

    const locks = await db.transaction(async (tx) => {
      await lockLiveGame(tx, gameId);
      const held = (await tx.execute(
        sql`select mode from pg_locks where relation = 'games'::regclass and pid = pg_backend_pid()`
      )) as unknown as { rows: Array<{ mode: string }> };
      return held.rows.map((row) => row.mode);
    });

    expect(locks).toContain('RowShareLock');
  });

  it('keeps the last situation, snap and answer saved for a game', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;
    const worker = createWorker(gameId, 'h', 'a', 's', 1);

    await db.transaction((tx) => saveLiveGame(tx, gameId, 1, toSituation(worker), { play: 1 }));
    worker.homeScore = 7;
    await db.transaction((tx) => saveLiveGame(tx, gameId, 2, toSituation(worker), { play: 2 }));

    const record = await db.transaction((tx) => lockLiveGame(tx, gameId));

    expect(record?.snap).toBe(2);
    expect(record?.situation.homeScore).toBe(7);
    expect(record?.answer).toEqual({ play: 2 });
  });

  it('writes the rosters again on a later save only when it is given them', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;
    const worker = createWorker(gameId, 'h', 'a', 's', 1);
    const rosters = { playerNames: [], playerOVRs: [], drawInjuries: true };
    const read = async () =>
      (await db.execute(
        sql`select rosters from live_games where game_id = ${gameId}`
      )) as unknown as {
        rows: Array<{ rosters: unknown }>;
      };

    await db.transaction((tx) =>
      saveLiveGame(tx, gameId, 1, toSituation(worker), null, { ...rosters, drawInjuries: false })
    );
    await db.transaction((tx) => saveLiveGame(tx, gameId, 2, toSituation(worker), null));
    expect((await read()).rows[0]?.rosters).toMatchObject({ drawInjuries: false });

    await db.transaction((tx) => saveLiveGame(tx, gameId, 3, toSituation(worker), null, rosters));
    expect((await read()).rows[0]?.rosters).toMatchObject({ drawInjuries: true });
  });

  it('replaces the situation and leaves the snap, the answer and the rosters as they were', async () => {
    const db = await initTestDatabase();
    const gameId = (await db.select({ id: games.id }).from(games).limit(1))[0]!.id;
    const worker = createWorker(gameId, 'h', 'a', 's', 1);
    const rosters = { playerNames: [], playerOVRs: [], drawInjuries: false };
    await db.transaction((tx) =>
      saveLiveGame(tx, gameId, 4, toSituation(worker), { play: 4 }, rosters)
    );

    worker.coachLevels = { home: 'aggressive' };
    await db.transaction((tx) => saveSituation(tx, gameId, toSituation(worker)));

    const record = await db.transaction((tx) => lockLiveGame(tx, gameId));
    expect(record?.situation.coachLevels).toEqual({ home: 'aggressive' });
    expect(record?.snap).toBe(4);
    expect(record?.answer).toEqual({ play: 4 });
    const read = (await db.execute(
      sql`select rosters from live_games where game_id = ${gameId}`
    )) as unknown as { rows: Array<{ rosters: unknown }> };
    expect(read.rows[0]?.rosters).toMatchObject({ drawInjuries: false });
  });
});
