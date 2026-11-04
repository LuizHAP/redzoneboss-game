import { games, plays, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, count, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameId: string;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  )[0]!.id;
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

const playTypesAfter = async (rowsBefore: number) =>
  (
    await db
      .select({ play_type: plays.playType })
      .from(plays)
      .where(eq(plays.gameId, gameId))
      .orderBy(plays.sequence)
  )
    .slice(rowsBefore)
    .map((row) => row.play_type);

describe('the try after a touchdown in a live game', () => {
  // Live and background games always kicked the extra point, even down 8 late in the game.
  it('goes for two when a 4th-quarter touchdown leaves the team 2 behind', async () => {
    await facade.executeLivePlay(gameId, 'auto');
    // Likely rolls succeed, so the run usually scores; when it comes up short, or penalties
    // (rolled on their own stream) flag it, the test runs it again.
    const restoreRandom = useLiveRandom(facade, (id, change) => {
      const rng = new RandomGenerator(seedOf(id, change));
      vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
      return rng;
    });

    let rows: string[] = [];
    try {
      for (let attempt = 0; attempt < 20 && !rows.includes('run'); attempt++) {
        await editLiveSituation(gameId, {
          quarter: 4,
          timeRemaining: 300,
          possession: 'home',
          down: 1,
          distance: 1,
          yardLine: 99,
          homeScore: 0,
          awayScore: 8,
        });
        const before = (
          await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId))
        )[0]!.n;
        await facade.executeLivePlay(gameId, 'run');
        rows = await playTypesAfter(before);
        if (!rows.includes('two_point_conversion') && !rows.includes('extra_point')) rows = [];
      }
    } finally {
      restoreRandom();
    }

    expect(rows.slice(0, 3)).toEqual(['run', 'two_point_conversion', 'kickoff']);
  });
});
