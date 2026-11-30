import type { Database } from '@endzone/database/types';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { removeGroupMember } from './removeGroupMember';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signOutForTest } from '@game/server/testing/testSession';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';
const STRANGER = '7a1c2b3a-0000-4000-8000-0000000000f2';

describe('removing a group member', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;
  let group: { id: string; code: string };

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
    await signUpForTest(db, STRANGER);
    group = await groupForTest(db, { ownerId: player.userId, memberIds: [FRIEND] });
  });

  it('removes the member for the owner and answers the new count, with no event', async () => {
    expect(await removeGroupMember({ groupId: group.id, memberId: FRIEND })).toEqual({
      ok: true,
      data: { memberCount: 1 },
    });
    expect(serverEventsForTest('group_joined')).toEqual([]);
  });

  it.each([
    [
      'not_owner',
      async () => {
        const other = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });
        return { groupId: other.id, memberId: FRIEND };
      },
    ],
    ['is_owner', async () => ({ groupId: group.id, memberId: player.userId })],
    ['not_found', async () => ({ groupId: group.id, memberId: STRANGER })],
  ] as const)('refuses with %s and its text', async (code, input) => {
    expect(await removeGroupMember(await input())).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage(code),
      code,
    });
  });

  it('refuses a malformed id before the service reads it', async () => {
    expect(await removeGroupMember({ groupId: 'nope', memberId: FRIEND })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('refuses a signed-out visitor', async () => {
    signOutForTest();

    expect(await removeGroupMember({ groupId: group.id, memberId: FRIEND })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });

  it('answers game_closed to a player who is neither invited nor an admin', async () => {
    closeGameForTest();

    expect(await removeGroupMember({ groupId: group.id, memberId: FRIEND })).toEqual({
      ok: false,
      error: 'game_closed',
    });
  });

  it('works for a coach whose career is being fast-forwarded', async () => {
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

    expect((await removeGroupMember({ groupId: group.id, memberId: FRIEND })).ok).toBe(true);
  });
});
