import { and, eq, gt } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, players, playerStats, seasons } from '@/db/schema/schema';
import { playerStatsTrackerService } from '@/services/playerStatsTracker/playerStatsTracker';
import { simulateGameQuick } from '@/simulation/simulationService';
import { initTestDatabase } from '@/tests/testDatabase';

const DEFENSIVE_POSITIONS = ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'];

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

describe('a week simulated in the background', () => {
  let db: Db;
  let seasonId: string;

  beforeAll(async () => {
    db = await initTestDatabase();
    seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!
      .id;
    const [userGame] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, userGame!.id, 'slow');
    try {
      await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);
    } finally {
      await backgroundGameSimulation.stopAll();
      vi.useRealTimers();
    }
  });

  it('credits tackles, sacks and interceptions to defensive players', async () => {
    const lines = await db
      .select({
        position: players.position,
        tackles: playerStats.tackles,
        sacks: playerStats.sacks,
        interceptions: playerStats.defensiveInterceptions,
      })
      .from(playerStats)
      .innerJoin(players, eq(players.id, playerStats.playerId))
      .where(eq(playerStats.seasonId, seasonId));
    const total = (key: 'tackles' | 'sacks' | 'interceptions') =>
      lines.reduce((sum, line) => sum + (line[key] ?? 0), 0);

    expect(total('tackles')).toBeGreaterThan(0);
    expect(total('sacks')).toBeGreaterThan(0);
    expect(total('interceptions')).toBeGreaterThan(0);
    const credited = lines.filter(
      (line) => (line.tackles ?? 0) + (line.sacks ?? 0) + (line.interceptions ?? 0) > 0
    );
    expect(credited.every((line) => DEFENSIVE_POSITIONS.includes(line.position))).toBe(true);
  });

  it('ranks defensive players in the tackles, sacks and interceptions leaders', async () => {
    const leaders = await playerStatsTrackerService.getTopStatLeaders(seasonId, 5);

    expect(leaders.tackles[0]?.tackles).toBeGreaterThan(0);
    expect(leaders.sacks[0]?.sacks).toBeGreaterThan(0);
    expect(leaders.interceptions[0]?.defensiveInterceptions).toBeGreaterThan(0);
  });
});

describe('a game simulated instantly', () => {
  it('credits its tackles to defensive players', async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const [game] = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1);

    await simulateGameQuick(game!.id, 42);

    const tacklers = await db
      .select({ position: players.position })
      .from(playerStats)
      .innerJoin(players, eq(players.id, playerStats.playerId))
      .where(and(eq(playerStats.seasonId, seasonId), gt(playerStats.tackles, 0)));
    expect(tacklers.length).toBeGreaterThan(0);
    expect(tacklers.every((line) => DEFENSIVE_POSITIONS.includes(line.position))).toBe(true);
  });
});
