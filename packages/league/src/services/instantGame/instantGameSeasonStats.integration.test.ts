import { games, playerStats, seasons } from '@endzone/database/schema/schema';
import { simulateGameQuick } from '@endzone/league/services/instantGame/simulateInstantGame';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

describe('season stats after an instantly simulated game', () => {
  // The engine also wrote each play to the season while the game's totals were saved at
  // the end, so every offensive stat and games played came out doubled.
  it('match the game box score exactly', async () => {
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

    const result = await simulateGameQuick(db, game.id, 42);

    const season = new Map(
      (await db.select().from(playerStats).where(eq(playerStats.seasonId, seasonId))).map((s) => [
        s.playerId,
        s,
      ])
    );
    expect(result.playerStats.length).toBeGreaterThan(0);
    for (const line of result.playerStats) {
      expect(season.get(line.playerId)).toMatchObject({
        gamesPlayed: 1,
        attempts: line.passAttempts,
        completions: line.passCompletions,
        passingYards: line.passingYards,
        rushingYards: line.rushingYards,
        receivingYards: line.receivingYards,
        tackles: line.tackles,
      });
    }
  });
});
