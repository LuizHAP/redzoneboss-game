import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getGroupPage } from './getGroupPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';

describe('the group page read', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
  });

  it('reads the page of a group the signed-in player is in, as that player', async () => {
    const group = await groupForTest(db, {
      ownerId: FRIEND,
      name: 'Os Cornetas',
      memberIds: [player.userId],
    });

    const page = await getGroupPage(player, group.id);

    expect(page?.group).toMatchObject({ id: group.id, name: 'Os Cornetas', isOwner: false });
    expect(page?.boards.week.rows.filter((row) => row.isMe)).toHaveLength(1);
  });

  it('answers null for a group the player is not in', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND });

    expect(await getGroupPage(player, group.id)).toBeNull();
  });

  it.each(['not-a-uuid', '', '1; drop table groups'])('answers null for "%s"', async (id) => {
    expect(await getGroupPage(player, id)).toBeNull();
  });

  it('answers no email, display name or account id other than the owner view member ids', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, memberIds: [player.userId] });

    const text = JSON.stringify(await getGroupPage(player, group.id));

    expect(text).not.toContain('@example.test');
    expect(text).not.toContain(FRIEND);
    expect(text).not.toContain(player.userId);
  });
});
