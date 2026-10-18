import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getHub } from './getHub';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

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
});
