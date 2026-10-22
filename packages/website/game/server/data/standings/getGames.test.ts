import { games } from '@endzone/database/schema/games';
import { asc, eq, inArray } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getGames } from './getGames';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the game records', () => {
  it('are the games of that status and week, newest first, a page at a time', async () => {
    const db = await openServerTestDatabase();
    const weekOne = await db
      .select()
      .from(games)
      .where(eq(games.week, 1))
      .orderBy(asc(games.scheduledDate));
    const played = weekOne.slice(0, 3).map((game) => game.id);
    await db.update(games).set({ status: 'completed' }).where(inArray(games.id, played));

    const completed = await getGames({
      seasonId: 'season-2026',
      status: 'completed',
      week: 1,
      limit: 10,
      offset: 0,
    });
    const secondPage = await getGames({
      seasonId: 'season-2026',
      status: 'completed',
      week: 1,
      limit: 2,
      offset: 2,
    });
    const wholeWeek = await getGames({
      seasonId: 'season-2026',
      status: null,
      week: 1,
      limit: 50,
      offset: 0,
    });

    expect(completed.map((game) => game.gameId).sort()).toEqual([...played].sort());
    expect(completed.every((game) => game.homeTeam.id === game.homeTeamId)).toBe(true);
    const dates = completed.map((game) => game.scheduledDate);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(secondPage.map((game) => game.gameId)).toEqual([completed[2]!.gameId]);
    expect(wholeWeek).toHaveLength(weekOne.length);
  });
});
