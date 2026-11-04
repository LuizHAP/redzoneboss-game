import { games, plays, seasons } from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { StaleSnapError } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/staleSnapError';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

function newFacade(db: Db): BackgroundGameSimulationFacade {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}

async function firstWeekGame(db: Db): Promise<string> {
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
    .limit(1);
  return game!.id;
}

async function playByPlay(db: Db, gameId: string): Promise<string[]> {
  const rows = await db
    .select({ quarter: plays.quarter, time: plays.time, description: plays.description })
    .from(plays)
    .where(eq(plays.gameId, gameId))
    .orderBy(asc(plays.sequence));
  return rows.map((row) => `${row.quarter} ${row.time} ${row.description}`);
}

describe('the snap number a live game request names', () => {
  it('makes one play when the same snap is asked twice at once, and answers both alike', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const facade = newFacade(db);

    const [first, second] = await Promise.all([
      facade.executeLivePlay(gameId, 'auto', undefined, 0),
      facade.executeLivePlay(gameId, 'auto', undefined, 0),
    ]);

    expect(first.play).toEqual(second.play);
    expect(first.nextSnap).toBe(1);
    expect(second.nextSnap).toBe(1);
    const twice = await playByPlay(db, gameId);

    const reference = await initTestDatabase();
    await newFacade(reference).executeLivePlay(gameId, 'auto', undefined, 0);
    expect(twice).toEqual(await playByPlay(reference, gameId));
  });

  it('answers a retry with the play already made', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const facade = newFacade(db);
    const made = await facade.executeLivePlay(gameId, 'auto', undefined, 0);
    const before = await playByPlay(db, gameId);

    const retried = await newFacade(db).executeLivePlay(gameId, 'auto', undefined, 0);

    expect(retried.play).toEqual(made.play);
    expect(retried.gameState).toEqual(made.gameState);
    expect(await playByPlay(db, gameId)).toEqual(before);
  });

  it('refuses a snap that is neither the next one nor a retry, with the current number', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const facade = newFacade(db);
    await facade.executeLivePlay(gameId, 'auto', undefined, 0);
    await facade.executeLivePlay(gameId, 'auto', undefined, 1);
    const before = await playByPlay(db, gameId);

    const stale = facade.executeLivePlay(gameId, 'auto', undefined, 0);
    const ahead = facade.executeLivePlay(gameId, 'auto', undefined, 5);

    await expect(stale).rejects.toEqual(new StaleSnapError(2));
    await expect(ahead).rejects.toEqual(new StaleSnapError(2));
    expect(await playByPlay(db, gameId)).toEqual(before);
  });

  it('makes one play per number over 100 snaps asked in pairs and retried', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const facade = newFacade(db);
    for (let snap = 0; snap < 100; snap++) {
      await Promise.all([
        facade.executeLivePlay(gameId, 'auto', undefined, snap),
        newFacade(db).executeLivePlay(gameId, 'auto', undefined, snap),
      ]);
      await facade.executeLivePlay(gameId, 'auto', undefined, snap);
    }
    const asked = await playByPlay(db, gameId);

    const reference = await initTestDatabase();
    const single = newFacade(reference);
    for (let snap = 0; snap < 100; snap++) {
      await single.executeLivePlay(gameId, 'auto', undefined, snap);
    }
    expect(asked).toEqual(await playByPlay(reference, gameId));
  }, 240_000);

  it('plays the same game on two servers taking turns as on one', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const servers = [newFacade(db), newFacade(db)];
    for (let snap = 0; snap < 60; snap++) {
      await servers[snap % 2]!.executeLivePlay(gameId, 'auto', undefined, snap);
    }
    const alternating = await playByPlay(db, gameId);

    const reference = await initTestDatabase();
    const single = newFacade(reference);
    for (let snap = 0; snap < 60; snap++) {
      await single.executeLivePlay(gameId, 'auto', undefined, snap);
    }
    expect(alternating).toEqual(await playByPlay(reference, gameId));
  }, 240_000);
});
