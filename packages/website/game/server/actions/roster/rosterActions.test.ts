import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readPlayerDevelopment } from './readPlayerDevelopment';
import { setPlayerStatus } from './setPlayerStatus';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { signOutForTest } from '@game/server/testing/testSession';

describe("the roster's actions", () => {
  let db: Database;
  let ownId: string;
  let otherId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    const player = await teamPlayerForTest(db);
    const [own] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, player.teamId), eq(players.status, 'active')))
      .limit(1);
    const [other] = await db
      .select({ id: players.id })
      .from(players)
      .where(ne(players.teamId, player.teamId))
      .limit(1);
    ownId = own!.id;
    otherId = other!.id;
  });

  const statusOf = async (id: string) =>
    (await db.select({ status: players.status }).from(players).where(eq(players.id, id)))[0]!
      .status;

  it("set a status on the player's own team", async () => {
    expect(await setPlayerStatus({ playerId: ownId, status: 'inactive' })).toEqual({
      ok: true,
      data: { playerId: ownId, status: 'inactive' },
    });
    expect(await statusOf(ownId)).toBe('inactive');
  });

  it("refuse another team's player and leave them as they were", async () => {
    const before = await statusOf(otherId);

    expect(await setPlayerStatus({ playerId: otherId, status: 'inactive' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'That player is not on your team',
    });
    expect(await readPlayerDevelopment({ playerId: otherId })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(await statusOf(otherId)).toBe(before);
  });

  it("read a player's OVR analysis, development and potential", async () => {
    const result = await readPlayerDevelopment({ playerId: ownId });

    expect(result).toMatchObject({
      ok: true,
      data: {
        breakdown: { overallRating: expect.any(Number) },
        predictions: expect.arrayContaining([
          expect.objectContaining({ year: expect.any(Number) }),
        ]),
        potential: expect.any(Object),
      },
    });
  });

  it('refuse without a session', async () => {
    signOutForTest();

    expect(await setPlayerStatus({ playerId: ownId, status: 'inactive' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(await statusOf(ownId)).toBe('active');
  });
});
