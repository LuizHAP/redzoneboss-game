import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, sql } from 'drizzle-orm';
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
        properties: { status: 'inactive', position: own!.position, injured: false },
      },
    ]);
  });

  it('refuse injured reserve for a healthy player and move a hurt one, sending whether he was hurt', async () => {
    const refused = await setPlayerStatus({ playerId: ownId, status: 'injured_reserve' });
    expect(refused).toMatchObject({
      ok: false,
      message: 'Only an injured player can be placed on injured reserve.',
    });
    expect(await statusOf(ownId)).toBe('active');

    const [game] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)))
      .limit(1);
    await db.execute(
      sql`insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name, weeks_out, weeks_left, counted_week, starter)
          values ('inj-1', ${player.career.id}, ${player.career.seasonId}, ${game!.id}, ${ownId}, ${player.teamId}, 1, 'knee', 5, 5, 1, true)`
    );

    expect(await setPlayerStatus({ playerId: ownId, status: 'injured_reserve' })).toMatchObject({
      ok: true,
    });
    expect(await statusOf(ownId)).toBe('injured_reserve');
    expect(serverEventsForTest('roster_status_changed')).toEqual([
      expect.objectContaining({ properties: expect.objectContaining({ injured: true }) }),
    ]);

    expect(await setPlayerStatus({ playerId: ownId, status: 'active' })).toMatchObject({
      ok: false,
      message: "Can't activate yet: 5 weeks left on the injury.",
    });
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
