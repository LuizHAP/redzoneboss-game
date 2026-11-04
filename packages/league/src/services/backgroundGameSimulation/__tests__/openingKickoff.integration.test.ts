import { games, plays, seasons } from '@endzone/database/schema/schema';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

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
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

describe('the start of a background game', () => {
  // A background game had no opening kickoff: the home team started at its own 20, and an
  // away team that got the ball first started at the opponent's 20.
  it('is a kickoff, and the first drive starts where the return ends', async () => {
    for (const game of weekOne.slice(1)) {
      await (await weekGameOf(facade, game.id)).play();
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
