import type { Database } from '@endzone/database/types';
import { leagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getLeaguePage } from './getLeaguePage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const OWNER = '7a1c2b3a-0000-4000-8000-0000000000e3';

describe('the league page reader', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER);
  });

  it('reads the league for a member', async () => {
    const { groupId } = await leagueForTest(db, { ownerId: OWNER, memberIds: [player.userId] });

    expect(await getLeaguePage(player, groupId)).toMatchObject({ groupId, status: 'lobby' });
  });

  it('answers null for a non-member, an unknown id and a malformed id', async () => {
    const { groupId } = await leagueForTest(db, { ownerId: OWNER });

    expect(await getLeaguePage(player, groupId)).toBeNull();
    expect(await getLeaguePage(player, '7a1c2b3a-0000-4000-8000-00000000ffff')).toBeNull();
    expect(await getLeaguePage(player, 'abc')).toBeNull();
  });
});
