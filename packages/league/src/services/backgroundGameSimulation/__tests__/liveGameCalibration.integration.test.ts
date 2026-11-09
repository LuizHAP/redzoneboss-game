import { games, liveGames, seasons, simulationCalibration } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { Calibration } from '@endzone/shared/types/calibration';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let first: string;
let second: string;

const savedCalibration = async (gameId: string) => {
  const [row] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
  return (row?.rosters as { calibration?: Calibration } | null)?.calibration;
};

beforeAll(async () => {
  db = await initTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const week = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)));
  first = week[0]!.id;
  second = week[1]!.id;
});

describe('the calibration of a live game', () => {
  // The whole situation of a live game lives in the database between requests, so a calibration
  // read again on every request would let a change of the table reach a game already begun.
  it('is the one it started with, kept with the game through every later request', async () => {
    await backgroundGameSimulation.executeLiveOpeningKickoff(first, 'home');
    expect((await savedCalibration(first))?.FUMBLES).toEqual(DEFAULT_CALIBRATION.FUMBLES);

    await db
      .update(simulationCalibration)
      .set({ values: { ...DEFAULT_CALIBRATION.FUMBLES, RUN_RATE: 0.5 } })
      .where(eq(simulationCalibration.groupKey, 'FUMBLES'));
    for (let play = 0; play < 3; play++) {
      await backgroundGameSimulation.executeLivePlay(first, 'auto');
    }

    expect((await savedCalibration(first))?.FUMBLES).toEqual(DEFAULT_CALIBRATION.FUMBLES);
  });

  it('is the one the table holds when the game starts', async () => {
    await backgroundGameSimulation.executeLiveOpeningKickoff(second, 'home');

    expect((await savedCalibration(second))?.FUMBLES.RUN_RATE).toBe(0.5);
  });
});
