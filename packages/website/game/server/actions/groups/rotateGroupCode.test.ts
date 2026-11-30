import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { isGroupCode } from '@endzone/shared/utils/groupCode';
import { beforeEach, describe, expect, it } from 'vitest';

import { rotateGroupCode } from './rotateGroupCode';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signOutForTest } from '@game/server/testing/testSession';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';
const OLD = 'K7M4QX9P';

describe('rotating a group code', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
  });

  it('gives the owner a new code', async () => {
    const group = await groupForTest(db, { ownerId: player.userId, code: OLD });

    const result = await rotateGroupCode({ groupId: group.id });

    expect(result.ok).toBe(true);
    const code = result.ok ? result.data.code : '';
    expect(isGroupCode(code)).toBe(true);
    expect(code).not.toBe(OLD);
  });

  it('refuses a member who is not the owner', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });

    expect(await rotateGroupCode({ groupId: group.id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('not_owner'),
      code: 'not_owner',
    });
  });

  it('answers not_found for a group the caller is not in', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND });

    expect(await rotateGroupCode({ groupId: group.id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('not_found'),
      code: 'not_found',
    });
  });

  it('refuses a signed-out visitor and answers game_closed to a player the closed game is shut to', async () => {
    const group = await groupForTest(db, { ownerId: player.userId });

    closeGameForTest();
    expect(await rotateGroupCode({ groupId: group.id })).toEqual({
      ok: false,
      error: 'game_closed',
    });
    signOutForTest();
    expect(await rotateGroupCode({ groupId: group.id })).toMatchObject({ ok: false });
  });
});
