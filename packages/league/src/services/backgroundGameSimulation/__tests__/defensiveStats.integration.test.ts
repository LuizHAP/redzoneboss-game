import { games, players, playerStats, seasons } from '@endzone/database/schema/schema';
import { simulateGameQuick } from '@endzone/league/services/instantGame/simulateInstantGame';
import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { requireDatabase, initTestDatabase } from '@endzone/league/testing/testDatabase';
import { playWeekGamesToEnd } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq, gt } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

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
    await playWeekGamesToEnd(userGame!.id);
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
    const leaders = await playerStatsTrackerService.getTopStatLeaders(
      requireDatabase(),
      seasonId,
      5
    );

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

    await simulateGameQuick(requireDatabase(), game!.id, 42);

    const tacklers = await db
      .select({ position: players.position })
      .from(playerStats)
      .innerJoin(players, eq(players.id, playerStats.playerId))
      .where(and(eq(playerStats.seasonId, seasonId), gt(playerStats.tackles, 0)));
    expect(tacklers.length).toBeGreaterThan(0);
    expect(tacklers.every((line) => DEFENSIVE_POSITIONS.includes(line.position))).toBe(true);
  });
});
