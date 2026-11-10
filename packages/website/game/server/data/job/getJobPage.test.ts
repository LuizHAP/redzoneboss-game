import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getJobPage } from './getJobPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's job page", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it('starts at the starting values with a goal and no history before the first game', async () => {
    const player = await teamPlayerForTest(db);

    const page = await getJobPage(player);

    expect(page.standing).toMatchObject({ owner: 60, fans: 60, lockerRoom: 60, wins: 0 });
    expect(page.strengthRank).toBeGreaterThanOrEqual(1);
    expect(page.strengthRank).toBeLessThanOrEqual(32);
    expect(page.history).toEqual([]);
  });

  it("reads the team's record of the career season", async () => {
    const player = await teamPlayerForTest(db);
    await db
      .update(teamStats)
      .set({ wins: 4, losses: 2 })
      .where(
        and(eq(teamStats.seasonId, player.career.seasonId), eq(teamStats.teamId, player.teamId))
      );

    const page = await getJobPage(player);

    expect(page.standing.wins).toBe(4);
  });
});
