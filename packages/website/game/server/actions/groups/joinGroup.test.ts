import { groupJoinAttempts, groupMembers } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signOutForTest } from '@game/server/testing/testSession';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

const OWNER = '7a1c2b3a-0000-4000-8000-0000000000f1';
const CODE = 'K7M4QX9P';
const WRONG = 'H3TWR8NB';

describe('joining a group', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;
  let group: { id: string; code: string };

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER);
    group = await groupForTest(db, { ownerId: OWNER, code: CODE });
  });

  const attempts = () => db.select().from(groupJoinAttempts);
  const mine = () => db.select().from(groupMembers).where(eq(groupMembers.userId, player.userId));

  it.each(['code', 'link'] as const)(
    'joins and counts it once, via %s, with the member count',
    async (via) => {
      expect(await joinGroup({ code: CODE, via })).toEqual({
        ok: true,
        data: { groupId: group.id, memberCount: 2, alreadyMember: false },
      });
      expect(serverEventsForTest('group_joined')).toEqual([
        {
          person: player,
          event: 'group_joined',
          properties: { group_id: group.id, via, member_count: 2 },
        },
      ]);
    }
  );

  it('answers alreadyMember for a group the player is in and sends nothing', async () => {
    await joinGroup({ code: CODE, via: 'code' });

    expect(await joinGroup({ code: CODE, via: 'code' })).toEqual({
      ok: true,
      data: { groupId: group.id, memberCount: 2, alreadyMember: true },
    });
    expect(serverEventsForTest('group_joined')).toHaveLength(1);
  });

  it('refuses a wrong code with its text and sends nothing', async () => {
    expect(await joinGroup({ code: WRONG, via: 'code' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('wrong_code'),
      code: 'wrong_code',
    });
    expect(serverEventsForTest('group_joined')).toEqual([]);
    expect(await attempts()).toHaveLength(1);
  });

  it('refuses a full group', async () => {
    for (let index = 0; index < 19; index += 1) {
      const id = `7a1c2b3a-0000-4000-8000-00000000a${String(index).padStart(3, '0')}`;
      await signUpForTest(db, id);
      await db.execute(
        sql`insert into group_members (group_id, user_id) values (${group.id}, ${id})`
      );
    }

    expect(await joinGroup({ code: CODE, via: 'code' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('group_full'),
      code: 'group_full',
    });
    expect(await mine()).toEqual([]);
    expect(serverEventsForTest('group_joined')).toEqual([]);
  });

  it('refuses a player already in 3 groups', async () => {
    for (let made = 0; made < 3; made += 1) await groupForTest(db, { ownerId: player.userId });

    expect(await joinGroup({ code: CODE, via: 'code' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('group_limit'),
      code: 'group_limit',
    });
    expect(serverEventsForTest('group_joined')).toEqual([]);
  });

  it('answers locked with the minutes in its text after 5 wrong codes', async () => {
    for (let wrong = 0; wrong < 5; wrong += 1) await joinGroup({ code: WRONG, via: 'code' });

    const answer = await joinGroup({ code: CODE, via: 'code' });

    expect(answer).toMatchObject({ ok: false, error: 'not_allowed', code: 'locked' });
    expect(answer).toMatchObject({
      message: expect.stringMatching(/^Muitas tentativas\. Tente de novo em 1[45] minutos\.$/),
    });
    expect(await mine()).toEqual([]);
    expect(await attempts()).toHaveLength(5);
  });

  it('refuses until the username is chosen, writing no attempt', async () => {
    await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);
    await playerForTest(player.authUserId);

    expect(await joinGroup({ code: WRONG, via: 'code' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('username_not_chosen'),
      code: 'username_not_chosen',
    });
    expect(await attempts()).toEqual([]);
    expect(await mine()).toEqual([]);
  });

  it('refuses a signed-out visitor', async () => {
    signOutForTest();

    expect(await joinGroup({ code: CODE, via: 'code' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });

  it('answers game_closed to a player who is neither invited nor an admin', async () => {
    closeGameForTest();

    expect(await joinGroup({ code: CODE, via: 'code' })).toEqual({
      ok: false,
      error: 'game_closed',
    });
  });

  it('lets a dismissed coach join', async () => {
    await dismissCareerForTest(db, player);
    await playerForTest(player.authUserId);

    expect((await joinGroup({ code: CODE, via: 'code' })).ok).toBe(true);
  });

  it('lets a coach whose career is being fast-forwarded join', async () => {
    const now = new Date();
    await takeMark(
      db,
      player.career.id,
      {
        adminUserId: '7a1c2b3a-0000-4000-8000-0000000096c1',
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );

    expect((await joinGroup({ code: CODE, via: 'code' })).ok).toBe(true);
  });

  it('refuses a code longer than 32 characters before the service reads it', async () => {
    expect(await joinGroup({ code: 'A'.repeat(33), via: 'code' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(await attempts()).toEqual([]);
  });
});
