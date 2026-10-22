import { games, plays } from '@endzone/database/schema/games';
import { asc, eq, or } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getTeamGames } from './getTeamGames';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe("a team's games", () => {
  it('are its games by week, from its side, with how many plays each has', async () => {
    const db = await openServerTestDatabase();
    const [first] = await db.select().from(games).where(eq(games.week, 1)).limit(1);
    const teamId = first!.awayTeamId;
    const schedule = await db
      .select()
      .from(games)
      .where(or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId)))
      .orderBy(asc(games.week));
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 17, awayScore: 24 })
      .where(eq(games.id, first!.id));
    await db.insert(plays).values(
      [1, 2].map((n) => ({
        id: `play-${n}`,
        gameId: first!.id,
        quarter: 1,
        time: '15:00',
        down: 1,
        distance: 10,
        yardLine: 25,
        playType: 'run' as const,
        result: 'gain',
        description: 'Run up the middle',
        teamId,
      }))
    );

    const teamGames = await getTeamGames('season-2026', teamId);

    expect(teamGames.map((game) => game.id)).toEqual(schedule.map((game) => game.id));
    expect(teamGames.find((game) => game.id === first!.id)).toMatchObject({
      isHomeGame: false,
      teamScore: 24,
      opponentScore: 17,
      playCount: 2,
    });
    expect(teamGames.filter((game) => game.id !== first!.id).every((g) => g.playCount === 0)).toBe(
      true
    );
  });
});
