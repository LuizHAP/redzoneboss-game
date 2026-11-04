import { games, plays, seasons, teamStats } from '@endzone/database/schema/schema';
import { simulateGame } from '@endzone/league/services/instantGame/simulateInstantGame';
import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('an instantly simulated game whose save fails halfway', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves none of it: no result, no standings, no plays', async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const game = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
        .limit(1)
    )[0]!;
    const standingsBefore = await db
      .select()
      .from(teamStats)
      .where(eq(teamStats.seasonId, seasonId));
    vi.spyOn(playerStatsTrackerService, 'batchUpdateStats').mockRejectedValue(
      new Error('connection lost')
    );

    await expect(simulateGame(db, game.id, { seed: 7 })).rejects.toThrow('connection lost');

    const [saved] = await db.select().from(games).where(eq(games.id, game.id));
    expect(saved).toMatchObject({ status: 'scheduled', homeScore: 0, awayScore: 0 });
    expect(await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId))).toEqual(
      standingsBefore
    );
    expect(await db.select().from(plays).where(eq(plays.gameId, game.id))).toHaveLength(0);
  });
});
