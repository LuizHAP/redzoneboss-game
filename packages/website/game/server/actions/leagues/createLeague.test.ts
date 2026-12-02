import { groups } from '@endzone/database/schema/groups';
import { leagueSeats, leagues } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createLeague } from './createLeague';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const valid = {
  name: ' Os Amigos ',
  deadlineTime: '21:00',
  timeZone: 'Europe/Oslo',
  teamId: 'team-gb',
};

describe('creating a friends league', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('answers with the code and name, and sends league_created and league_club_taken only', async () => {
    const answer = await createLeague(valid);

    expect(answer).toMatchObject({
      ok: true,
      data: { name: 'Os Amigos', code: expect.any(String) },
    });
    if (!answer.ok) return;
    const [league] = await db.select().from(leagues);
    expect(league).toMatchObject({ deadlineMinutes: 1260, timeZone: 'Europe/Oslo' });
    expect(serverEventsForTest('league_created')).toEqual([
      {
        person: player,
        event: 'league_created',
        properties: { group_id: answer.data.groupId, deadline_hour: 21 },
      },
    ]);
    expect(serverEventsForTest('league_club_taken')).toEqual([
      {
        person: player,
        event: 'league_club_taken',
        properties: { group_id: answer.data.groupId, humans: 1, after_start: false },
      },
    ]);
    expect(serverEventsForTest('group_created')).toEqual([]);
  });

  it.each([
    [
      'username_not_chosen',
      async () => {
        await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);
        await playerForTest(player.authUserId);
      },
    ],
    [
      'admin_account',
      async () => {
        await db.execute(sql`insert into admins (user_id) values (${player.userId})`);
        await playerForTest(player.authUserId);
      },
    ],
  ] as const)('refuses with %s and its text', async (code, arrange) => {
    await arrange();

    expect(await createLeague(valid)).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage(code),
      code,
    });
    expect(await db.select().from(leagues)).toEqual([]);
    expect(serverEventsForTest('league_created')).toEqual([]);
  });

  it('refuses a second league with already_in_league', async () => {
    await createLeague(valid);

    expect(await createLeague({ ...valid, name: 'Outra', teamId: 'team-kc' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('already_in_league'),
      code: 'already_in_league',
    });
  });

  it('refuses an account in 3 groups with group_limit and stores nothing new', async () => {
    for (const name of ['Um grupo', 'Dois grupos', 'Tres grupos']) {
      await groupForTest(db, { ownerId: player.userId, name });
    }

    expect(await createLeague(valid)).toMatchObject({ ok: false, code: 'group_limit' });
    expect(await db.select().from(groups)).toHaveLength(3);
  });

  it('answers invalid_input for a name, a time and a time zone', async () => {
    expect(await createLeague({ ...valid, name: 'ab' })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: leagueRefusalMessage('invalid_name'),
    });
    expect(await createLeague({ ...valid, deadlineTime: '25:00' })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: leagueRefusalMessage('invalid_time'),
    });
    expect(await createLeague({ ...valid, timeZone: 'Mars/Base' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(await db.select().from(leagueSeats)).toEqual([]);
  });

  it('refuses a club that does not exist with its message and sends nothing', async () => {
    expect(await createLeague({ ...valid, teamId: 'team-nowhere' })).toMatchObject({
      ok: false,
      code: 'unknown_club',
    });
    expect(serverEventsForTest('league_created')).toEqual([]);
  });
});
