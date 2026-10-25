import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readPlayerDevelopment } from './readPlayerDevelopment';
import { setPlayerStatus } from './setPlayerStatus';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signOutForTest } from '@game/server/testing/testSession';

describe("the roster's actions", () => {
  let db: Database;
  let ownId: string;
  let otherId: string;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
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

  const statusOf = async (id: string, careerId = player.career.id) =>
    (
      await db
        .select({ status: careerPlayers.status })
        .from(careerPlayers)
        .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, id)))
    )[0]!.status;

  it("set a status on the player's own team", async () => {
    expect(await setPlayerStatus({ playerId: ownId, status: 'inactive' })).toEqual({
      ok: true,
      data: { playerId: ownId, status: 'inactive' },
    });
    expect(await statusOf(ownId)).toBe('inactive');
    const [own] = await db.select().from(players).where(eq(players.id, ownId));
    expect(serverEventsForTest('roster_status_changed')).toEqual([
      {
        person: player,
        event: 'roster_status_changed',
        properties: { status: 'inactive', position: own!.position },
      },
    ]);
  });

  it("change only the player's career: the base roster and another career keep the status", async () => {
    const other = await careerForTest(db, player.teamId);
    const [base] = await db.select().from(players).where(eq(players.id, ownId));

    await setPlayerStatus({ playerId: ownId, status: 'inactive' });

    expect(await statusOf(ownId, other.id)).toBe('active');
    expect((await db.select().from(players).where(eq(players.id, ownId)))[0]).toEqual(base);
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
    expect(serverEventsForTest('roster_status_changed')).toEqual([]);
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
