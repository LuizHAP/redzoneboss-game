import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getGroupPage } from './getGroupPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000f1';
const UNKNOWN_GROUP = '7a1c2b3a-0000-4000-8000-0000000000ee';

describe('the group page read for someone outside the group', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
  });

  it('answers a group that exists and one that does not with the same null', async () => {
    const group = await groupForTest(db, { ownerId: FRIEND, name: 'Segredo' });

    const notMine = await getGroupPage(player, group.id);
    const unknown = await getGroupPage(player, UNKNOWN_GROUP);

    expect(notMine).toBeNull();
    expect(unknown).toStrictEqual(notMine);
  });
});
