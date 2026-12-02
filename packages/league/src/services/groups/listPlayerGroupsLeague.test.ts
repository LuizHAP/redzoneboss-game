import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { listPlayerGroups } from './listPlayerGroups';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000008a1';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
});

describe('listPlayerGroups with a friends league', () => {
  it('marks the league group and leaves a plain group unmarked', async () => {
    const league = await leagueForTest(db, { ownerId: OWNER, name: 'A liga' });
    const plain = await groupForTest(db, { ownerId: OWNER, name: 'Um grupo' });

    const groups = await listPlayerGroups(db, OWNER);

    expect(groups.find((group) => group.id === league.groupId)).toMatchObject({ league: true });
    expect(groups.find((group) => group.id === plain.id)).not.toHaveProperty('league');
  });
});
