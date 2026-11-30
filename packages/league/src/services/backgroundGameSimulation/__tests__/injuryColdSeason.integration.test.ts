import { games, injuries, liveGames } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { careerSeasonForTest } from '@endzone/league/testing/careerSeasonForTest';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq, or } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

// A rate at which any draw would show up, so that none drawn proves the flag was honoured
vi.mock('@endzone/engine/injuries/injuryConstants', async (original) => ({
  ...(await original<typeof import('@endzone/engine/injuries/injuryConstants')>()),
  INJURY_RATE_PER_WEIGHT: 0.004,
}));

// A career begun before injuries existed: its live game has no injury flag in the saved rosters,
// no injuries in the situation, and the table holds nothing from before.
describe('a game of a season that began before injuries', () => {
  it('plays to its end with no error and draws no injury', async () => {
    const db = await initTestDatabase();
    const career = await careerSeasonForTest(db);
    const [game] = await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, career.seasonId),
          eq(games.week, 1),
          or(eq(games.homeTeamId, career.teamId), eq(games.awayTeamId, career.teamId))
        )
      );
    await backgroundGameSimulation.executeLivePlay(game!.id, 'auto');
    const [saved] = await db.select().from(liveGames).where(eq(liveGames.gameId, game!.id));
    const {
      drawInjuries: _flag,
      startingIds: _ids,
      ...oldRosters
    } = saved!.rosters as Record<string, unknown>;
    const { injuries: _carried, ...oldSituation } = saved!.situation as Record<string, unknown>;
    await db
      .update(liveGames)
      .set({ rosters: oldRosters, situation: oldSituation })
      .where(eq(liveGames.gameId, game!.id));

    const finished = await backgroundGameSimulation.finishLiveGame(game!.id);

    expect(finished.gameState.isCompleted).toBe(true);
    expect(finished.injuries).toEqual([]);
    expect(await db.select().from(injuries).where(eq(injuries.gameId, game!.id))).toEqual([]);
  });
});
