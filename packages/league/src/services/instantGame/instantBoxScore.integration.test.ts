import { games, seasons, teamGameStats } from '@endzone/database/schema/schema';
import { simulateGame } from '@endzone/league/services/instantGame/simulateInstantGame';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

// The instant simulation saved the box score without its
// touchdowns, field goals and possessions, so its games had scores nothing explained.
describe('the box score of an instantly simulated game', () => {
  it('explains the final score', async () => {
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

    const result = await simulateGame(db, game.id, { seed: 7 });

    const boxes = await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, game.id));
    expect(boxes).toHaveLength(2);
    for (const box of boxes) {
      const points =
        box.teamId === result.homeTeamId ? result.finalScore.home : result.finalScore.away;
      const touchdowns = box.passingTouchdowns + box.rushingTouchdowns + box.returnTouchdowns;
      const fromScores = 6 * touchdowns + 3 * box.fieldGoalsMade;
      // What is left is extra points, two-point tries and safeties.
      expect(points - fromScores).toBeGreaterThanOrEqual(0);
      expect(points - fromScores).toBeLessThanOrEqual(2 * touchdowns + 4);
      expect(box.possessions).toBeGreaterThan(0);
    }
  });
});
