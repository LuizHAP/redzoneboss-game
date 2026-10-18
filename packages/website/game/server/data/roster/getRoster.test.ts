import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getRoster } from './getRoster';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's roster", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the player's own team, grouped by status, with its counts", async () => {
    const player = await teamPlayerForTest(db);
    const onTeam = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, player.teamId));

    const { roster, rosterCounts } = await getRoster(player);

    expect(roster.all.map((p) => p.id).sort()).toEqual(onTeam.map((p) => p.id).sort());
    expect(rosterCounts?.total).toBe(onTeam.length);
  });
});
