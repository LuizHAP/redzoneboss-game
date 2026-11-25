import {
  games,
  players,
  playerStats,
  plays,
  seasons,
  simulationCalibration,
} from '@endzone/database/schema/schema';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { playWeekGamesToEnd } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let seasonId: string;

beforeAll(async () => {
  db = await initTestDatabase();
  seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
  await db
    .update(simulationCalibration)
    .set({ values: { BLOCK_RATE: 1 } })
    .where(eq(simulationCalibration.groupKey, 'EXTRA_POINT'));
  const userGame = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(1)
  )[0]!;
  await playWeekGamesToEnd(userGame.id);
}, 120_000);

// With the block certain for every kick that is no good, a week of games shows it in the log and the box score.
describe('a week simulated in the background with every missed extra point blocked', () => {
  it('saves a blocked extra point as blocked, never as a plain miss', async () => {
    const rows = await db.select().from(plays).where(eq(plays.playType, 'extra_point'));

    expect(rows.some((row) => row.description.endsWith('is BLOCKED'))).toBe(true);
    expect(rows.some((row) => row.description.endsWith('is NO GOOD!'))).toBe(false);
    for (const row of rows.filter((candidate) => candidate.result === 'extra_point_blocked')) {
      expect(row.isScoring).toBe(false);
    }
  });

  it('counts a blocked extra point as an attempt for the kicker and not as a make', async () => {
    const rows = await db.select().from(plays).where(eq(plays.playType, 'extra_point'));
    const lines = await db
      .select({ attempted: playerStats.extraPointsAttempted, made: playerStats.extraPointsMade })
      .from(playerStats)
      .innerJoin(players, eq(players.id, playerStats.playerId))
      .where(and(eq(playerStats.seasonId, seasonId), eq(players.position, 'K')));
    const total = (field: 'attempted' | 'made') =>
      lines.reduce((sum, line) => sum + (line[field] ?? 0), 0);

    expect(total('attempted')).toBe(rows.length);
    expect(total('made')).toBe(rows.filter((row) => row.result === 'extra_point_good').length);
    expect(total('made')).toBeLessThan(total('attempted'));
  });
});
