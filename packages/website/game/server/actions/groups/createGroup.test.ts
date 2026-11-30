import { groupMembers, groups } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { isGroupCode } from '@endzone/shared/utils/groupCode';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createGroup } from './createGroup';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signOutForTest } from '@game/server/testing/testSession';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

describe('creating a group', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  const stored = () => db.select().from(groups);

  it('stores the group and counts it once', async () => {
    const answer = await createGroup({ name: ' Os Cornetas ' });

    expect(answer.ok).toBe(true);
    if (!answer.ok) return;
    expect(answer.data).toMatchObject({ name: 'Os Cornetas', groupsOfAccount: 1 });
    expect(isGroupCode(answer.data.code)).toBe(true);
    expect(await stored()).toMatchObject([{ id: answer.data.id, ownerId: player.userId }]);
    expect(await db.select().from(groupMembers)).toHaveLength(1);
    expect(serverEventsForTest('group_created')).toEqual([
      {
        person: player,
        event: 'group_created',
        properties: { group_id: answer.data.id, groups_of_account: 1 },
      },
    ]);
  });

  it('refuses a name of 2 characters with its message and sends nothing', async () => {
    expect(await createGroup({ name: 'ab' })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: 'O nome deve ter de 3 a 30 caracteres.',
    });
    expect(await stored()).toEqual([]);
    expect(serverEventsForTest('group_created')).toEqual([]);
  });

  it('refuses until the username is chosen, storing and sending nothing', async () => {
    await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);
    await playerForTest(player.authUserId);

    expect(await createGroup({ name: 'Os Cornetas' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('username_not_chosen'),
      code: 'username_not_chosen',
    });
    expect(await stored()).toEqual([]);
    expect(serverEventsForTest('group_created')).toEqual([]);
  });

  it('refuses the 4th group with its text and sends nothing for it', async () => {
    for (let made = 0; made < 3; made += 1) await groupForTest(db, { ownerId: player.userId });

    expect(await createGroup({ name: 'Quarto' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: groupRefusalMessage('group_limit'),
      code: 'group_limit',
    });
    expect(await stored()).toHaveLength(3);
    expect(serverEventsForTest('group_created')).toEqual([]);
  });

  it('refuses a signed-out visitor', async () => {
    signOutForTest();

    expect(await createGroup({ name: 'Os Cornetas' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });

  it('answers game_closed to a player who is neither invited nor an admin', async () => {
    closeGameForTest();

    expect(await createGroup({ name: 'Os Cornetas' })).toEqual({ ok: false, error: 'game_closed' });
    expect(await stored()).toEqual([]);
  });

  it('lets a dismissed coach create one', async () => {
    await dismissCareerForTest(db, player);
    await playerForTest(player.authUserId);

    expect((await createGroup({ name: 'Os Cornetas' })).ok).toBe(true);
  });

  it('lets a coach whose career is being fast-forwarded create one', async () => {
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

    expect((await createGroup({ name: 'Os Cornetas' })).ok).toBe(true);
  });
});
