import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { games, seasons, teamGameStats } from '@/db/schema/schema';
import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '@/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import type { LiveGameService } from '@/services/backgroundGameSimulation/liveGameService';
import type {
  BackgroundGameWorker,
  TeamGameStats,
} from '@/services/backgroundGameSimulation/types';
import { loadGameBoxScore } from '@/services/gameBoxScore/loadGameBoxScore';
import { initTestDatabase } from '@/tests/testDatabase';

const GAMES = 16;

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOne: string[];

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOne = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(GAMES)
  ).map((game) => game.id);
  for (const gameId of weekOne) await backgroundGameSimulation.finishLiveGame(gameId);
}, 120_000);

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

const workerOf = (gameId: string): BackgroundGameWorker =>
  (
    (
      backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
    ).getInstance() as unknown as { liveGameService: LiveGameService }
  ).liveGameService.getState(gameId)!.worker;

const seconds = (clock: string | null) => {
  const [minutes, rest] = (clock ?? '0:00').split(':').map(Number);
  return minutes! * 60 + rest!;
};

const counted = (stats: TeamGameStats) => ({
  firstDowns: stats.firstDowns,
  thirdDownAttempts: stats.thirdDownAttempts,
  thirdDownConversions: stats.thirdDownConversions,
  possessions: stats.possessions,
});

// A finished game's box score kept 0 first downs, third downs, possessions and "00:00", while the
// game had counted them on every snap.
describe("a finished game's box score", () => {
  it('keeps the first downs, third downs and possessions the game counted', async () => {
    for (const gameId of weekOne) {
      const worker = workerOf(gameId);
      const stored = await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, gameId));
      const home = stored.find((row) => row.teamId === worker.homeTeamId)!;
      const away = stored.find((row) => row.teamId === worker.awayTeamId)!;

      expect({
        gameId,
        home: counted({ ...worker.homeStats, ...home }),
        away: counted({ ...worker.awayStats, ...away }),
      }).toEqual({
        gameId,
        home: counted(worker.homeStats),
        away: counted(worker.awayStats),
      });
      expect(home.firstDowns + away.firstDowns).toBeGreaterThan(0);
    }
  });

  it("reaches the end-of-game screens through the game's details", async () => {
    for (const gameId of weekOne) {
      const worker = workerOf(gameId);
      const boxScore = await loadGameBoxScore(db, {
        id: gameId,
        homeTeamId: worker.homeTeamId,
        awayTeamId: worker.awayTeamId,
      });

      expect(boxScore).toMatchObject({
        home: {
          firstDowns: worker.homeStats.firstDowns,
          possessions: worker.homeStats.possessions,
        },
        away: {
          firstDowns: worker.awayStats.firstDowns,
          possessions: worker.awayStats.possessions,
        },
      });
    }
  });

  // The game's own count adds a play's whole runoff even when the clock stops at 0:00 or at the
  // two-minute warning; the box score keeps the clock that ran.
  it('keeps a time of possession within the clock that ran', async () => {
    for (const gameId of weekOne) {
      const worker = workerOf(gameId);
      const stored = await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, gameId));
      const home = seconds(
        stored.find((row) => row.teamId === worker.homeTeamId)!.timeOfPossession
      );
      const away = seconds(
        stored.find((row) => row.teamId === worker.awayTeamId)!.timeOfPossession
      );
      const gameLength = 3600 + (worker.quarter > 4 ? (worker.quarter - 4) * 600 : 0);

      expect(home).toBeGreaterThan(0);
      expect(away).toBeGreaterThan(0);
      expect(home).toBeLessThanOrEqual(worker.homeStats.timeOfPossessionSeconds);
      expect(away).toBeLessThanOrEqual(worker.awayStats.timeOfPossessionSeconds);
      expect(home + away).toBeLessThanOrEqual(gameLength);
    }
  });
});
