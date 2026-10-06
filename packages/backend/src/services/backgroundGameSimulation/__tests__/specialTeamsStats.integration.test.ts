import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, players, playerStats, seasons } from '@/db/schema/schema';
import { playerStatsTrackerService } from '@/services/playerStatsTracker/playerStatsTracker';
import { simulateGameQuick } from '@/simulation/simulationService';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

async function regularSeasonId(db: Db): Promise<string> {
  return (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
}

async function weekOneGame(db: Db, seasonId: string) {
  return (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1)
  )[0]!;
}

function specialTeamsLines(db: Db, seasonId: string) {
  return db
    .select({
      position: players.position,
      punts: playerStats.punts,
      puntYards: playerStats.puntYards,
      extraPoints: playerStats.extraPointsAttempted,
    })
    .from(playerStats)
    .innerJoin(players, eq(players.id, playerStats.playerId))
    .where(eq(playerStats.seasonId, seasonId));
}

// Punters never had a stat: no play named them and the season stats had no punting columns.
describe('a week simulated in the background', () => {
  let db: Db;
  let seasonId: string;

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = await regularSeasonId(db);
    const userGame = await weekOneGame(db, seasonId);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, userGame.id, 'slow');
    try {
      await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);
    } finally {
      await backgroundGameSimulation.stopAll();
      vi.useRealTimers();
    }
  });

  it('credits punts to punters and extra points to kickers', async () => {
    const lines = await specialTeamsLines(db, seasonId);

    const punting = lines.filter((line) => (line.punts ?? 0) > 0);
    expect(punting.length).toBeGreaterThan(0);
    expect(punting.every((line) => line.position === 'P' && (line.puntYards ?? 0) > 0)).toBe(true);
    const kicking = lines.filter((line) => (line.extraPoints ?? 0) > 0);
    expect(kicking.length).toBeGreaterThan(0);
    expect(kicking.every((line) => line.position === 'K')).toBe(true);
  });

  it('ranks punters and kickers among their own leaders', async () => {
    const leaders = await playerStatsTrackerService.getTopStatLeaders(seasonId, 5);

    expect(leaders.puntYards[0]?.puntYards).toBeGreaterThan(0);
    expect(leaders.puntYards.every((leader) => leader.position === 'P')).toBe(true);
    expect(leaders.extraPointsMade[0]?.extraPointsMade).toBeGreaterThan(0);
    expect(leaders.extraPointsMade.every((leader) => leader.position === 'K')).toBe(true);
  });
});

describe('a game simulated instantly', () => {
  it('credits its punts to its punters', async () => {
    const db = await initTestDatabase();
    const seasonId = await regularSeasonId(db);

    await simulateGameQuick((await weekOneGame(db, seasonId)).id, 42);

    const punting = (await specialTeamsLines(db, seasonId)).filter((line) => (line.punts ?? 0) > 0);
    expect(punting.length).toBeGreaterThan(0);
    expect(punting.every((line) => line.position === 'P' && (line.puntYards ?? 0) > 0)).toBe(true);
  });
});
