import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';

import { games, plays, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

type Database = Awaited<ReturnType<typeof initTestDatabase>>;

let db: Database;
let weekOne: (typeof games.$inferSelect)[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOne = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekOne[0]!.id, 'slow');
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
  vi.useRealTimers();
});

describe('the start of a background game', () => {
  // A background game had no opening kickoff: the home team started at its own 20, and an
  // away team that got the ball first started at the opponent's 20.
  it('is a kickoff, and the first drive starts where the return ends', async () => {
    for (const game of weekOne.slice(1)) {
      await facade.executeBackgroundPlay(game.id);
      const [kickoff, firstSnap] = await db
        .select({
          playType: plays.playType,
          result: plays.result,
          yardLine: plays.yardLine,
          teamId: plays.teamId,
        })
        .from(plays)
        .where(eq(plays.gameId, game.id))
        .orderBy(plays.sequence);

      expect(kickoff!.playType).toBe('kickoff');
      if (kickoff!.result === 'return_touchdown') continue;
      expect(firstSnap!.teamId).not.toBe(kickoff!.teamId);
      expect(firstSnap!.yardLine).toBe(kickoff!.yardLine);
    }
  });
});
