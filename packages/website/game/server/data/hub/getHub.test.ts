import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getHub } from './getHub';

import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const BASE_SEASON = 'season-2026';

describe("the player's Central", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the hub of the player's team, with the current week of the league", async () => {
    const player = await teamPlayerForTest(db);

    const hub = await getHub(player);

    expect(hub?.team.id).toBe(player.teamId);
    expect(hub?.season?.currentWeek).toBe(1);
    expect(hub?.weekGames).toHaveLength(16);
    expect(hub?.roster.count).toBeGreaterThan(0);
  });

  it("does not move with another player's career or the league's base season", async () => {
    const player = await teamPlayerForTest(db);
    const other = await careerForTest(db, player.teamId);
    const before = await getHub(player);
    for (const seasonId of [other.seasonId, BASE_SEASON]) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 30, awayScore: 3 })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
      await db
        .update(teamStats)
        .set({ wins: 1, pointsFor: 30 })
        .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, player.teamId)));
    }
    await db
      .update(careerPlayers)
      .set({ teamId: null })
      .where(eq(careerPlayers.careerId, other.id));

    const hub = await getHub(player);

    expect(hub).toEqual(before);
    expect(hub?.weekGames.every((game) => game.status === 'scheduled')).toBe(true);
  });
});
