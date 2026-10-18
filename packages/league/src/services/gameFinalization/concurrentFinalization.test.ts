import {
  games,
  players,
  plays,
  seasons,
  teamGameStats,
  teamStats,
} from '@endzone/database/schema/schema';
import type { Game } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, count, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finalizeGame } from './gameFinalization';

describe('finalizing the same game twice at once', () => {
  let db: Database;
  let game: Game;

  async function recordOf(teamId: string) {
    const rows = await db
      .select({ wins: teamStats.wins, pointsFor: teamStats.pointsFor })
      .from(teamStats)
      .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, game.seasonId)));
    return rows[0] ?? { wins: 0, pointsFor: 0 };
  }

  beforeEach(async () => {
    db = await createTestDatabase();
    const season = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!;
    game = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, season.id), eq(games.status, 'scheduled')))
        .limit(1)
    )[0]!;
    const rusher = (
      await db.select().from(players).where(eq(players.teamId, game.homeTeamId)).limit(1)
    )[0]!;

    await db.insert(plays).values({
      id: 'concurrent-finalization-play',
      gameId: game.id,
      quarter: 1,
      time: '15:00',
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'run',
      result: 'gain',
      yardsGained: 6,
      playerId: rusher.id,
      description: 'Run for 6 yards',
      teamId: game.homeTeamId,
    });
  });

  it('records one result, and the standings count it once', async () => {
    const before = await recordOf(game.homeTeamId);
    const score = { home: 21, away: 14 };

    const outcomes = await Promise.all([
      finalizeGame(game.id, score, db),
      finalizeGame(game.id, score, db),
    ]);

    expect(outcomes.filter((outcome) => outcome.finalized)).toHaveLength(1);
    const after = await recordOf(game.homeTeamId);
    expect(after.wins).toBe(before.wins + 1);
    expect(after.pointsFor).toBe(before.pointsFor + 21);
    const [boxScores] = await db
      .select({ rows: count() })
      .from(teamGameStats)
      .where(eq(teamGameStats.gameId, game.id));
    expect(boxScores!.rows).toBe(2);
  });
});
