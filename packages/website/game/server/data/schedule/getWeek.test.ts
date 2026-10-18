import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getWeek } from './getWeek';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe("a week's games", () => {
  it("are the season's games of that week, each with both teams and its stadium", async () => {
    const db = await openServerTestDatabase();
    const [season] = await db.select().from(seasons);
    const weekTwo = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, season!.id), eq(games.week, 2)));

    const read = await getWeek(season!.id, 2);

    expect(read.map((game) => game.id).sort()).toEqual(weekTwo.map((game) => game.id).sort());
    for (const game of read) {
      expect(game.week).toBe(2);
      expect(game.homeTeam.id).toBe(game.homeTeamId);
      expect(game.awayTeam.id).toBe(game.awayTeamId);
      expect(game.stadium.id).toBe(game.stadiumId);
      expect(game.homeTeam.name).not.toBe('');
    }
  });
});
