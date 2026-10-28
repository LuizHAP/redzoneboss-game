import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readStandingsTab } from './readStandingsTab';

import { loadStandingsSearchParams } from '@game/navigation/standingsSearchParams';
import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the standings page's open tab", () => {
  let db: Database;
  let player: TeamPlayer;

  const read = (query: string) =>
    readStandingsTab(player, loadStandingsSearchParams(new URLSearchParams(query)));

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('reads only the standings by default', async () => {
    const tab = await read('');

    expect(Object.keys(tab)).toEqual(['standings']);
  });

  it('reads the current week of games when the link names no week', async () => {
    await db.update(games).set({ status: 'completed' }).where(eq(games.week, 1));

    const { gameRecords } = await read('tab=games&status=all');

    expect(gameRecords?.week).toBe(2);
    expect(gameRecords?.games).toHaveLength(10);
    expect(gameRecords?.games.every((game) => game.week === 2)).toBe(true);
  });

  it('reads the Super Bowl week once the season is over', async () => {
    const [season] = await db
      .update(seasons)
      .set({ status: 'completed', currentWeek: 23 })
      .where(eq(seasons.id, player.career.seasonId))
      .returning();

    const { gameRecords } = await read('tab=games&status=all');

    expect(gameRecords?.totalWeeks).toBe(season?.totalWeeks);
    expect(gameRecords?.week).toBe((season?.totalWeeks ?? 0) + 4);
  });

  it('reads the week the link names, or every week for all', async () => {
    expect((await read('tab=games&status=all&week=3')).gameRecords?.week).toBe(3);
    expect((await read('tab=games&status=all&week=all')).gameRecords?.week).toBeNull();
  });

  it('reads the first page when the link carries a negative offset', async () => {
    const { gameRecords } = await read('tab=games&status=all&week=1&offset=-10');

    expect(gameRecords?.games).toHaveLength(10);
  });

  it("reads a team's numbers whatever the tab, with the plays of the game in the link", async () => {
    const [game] = await db.select().from(games).limit(1);

    const tab = await read(`tab=rankings&teamId=${game!.homeTeamId}&game=${game!.id}`);

    expect(Object.keys(tab)).toEqual(['team']);
    expect(tab.team?.details?.team.id).toBe(game!.homeTeamId);
    expect(tab.team?.plays).toEqual([]);
  });

  it('compares two teams only once the link names both', async () => {
    const [game] = await db.select().from(games).limit(1);

    const one = await read(`tab=compare&team1=${game!.homeTeamId}`);
    const both = await read(`tab=compare&team1=${game!.homeTeamId}&team2=${game!.awayTeamId}`);

    expect(one.comparison?.teams).toHaveLength(32);
    expect(one.comparison?.result).toBeNull();
    expect(both.comparison?.result?.team2.id).toBe(game!.awayTeamId);
  });
});
