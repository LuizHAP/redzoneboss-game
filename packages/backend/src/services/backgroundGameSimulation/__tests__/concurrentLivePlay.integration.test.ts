import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import type { Database } from '@/db/connection';
import { games, plays, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('two plays of a live game requested at once', () => {
  let db: Database;
  let gameId: string;

  // A touchback kickoff takes no time and is saved with the same state as the snap that follows,
  // so the play type is part of what tells two plays apart.
  const startingStates = async () =>
    (
      await db
        .select({
          quarter: plays.quarter,
          time: plays.time,
          down: plays.down,
          distance: plays.distance,
          yardLine: plays.yardLine,
          playType: plays.playType,
        })
        .from(plays)
        .where(eq(plays.gameId, gameId))
        .orderBy(plays.sequence)
    ).map((play) => JSON.stringify(play));

  beforeAll(async () => {
    db = await initTestDatabase();
    const season = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!;
    gameId = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, season.id), eq(games.week, 1)))
        .limit(1)
    )[0]!.id;
    await backgroundGameSimulation.executeLivePlay(gameId, 'run');
  });

  afterAll(async () => {
    await backgroundGameSimulation.stopAll();
  });

  it('plays them one after the other, each from the state the last one left', async () => {
    const before = (await startingStates()).length;

    await Promise.all([
      backgroundGameSimulation.executeLivePlay(gameId, 'run'),
      backgroundGameSimulation.executeLivePlay(gameId, 'run'),
    ]);

    const newPlays = (await startingStates()).slice(before);
    expect(newPlays.length).toBeGreaterThanOrEqual(2);
    expect(new Set(newPlays).size).toBe(newPlays.length);
  });
});
