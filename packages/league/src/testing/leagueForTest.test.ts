import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { accountForTest } from './accountForTest';
import { leagueForTest } from './leagueForTest';
import { rowsForTest } from './rowsForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000006a1';
const FRIEND = '5c1a0000-0000-4000-8000-0000000006a2';

describe('leagueForTest', () => {
  let db: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeEach(async () => {
    db = await createTestDatabase();
    await accountForTest(db, OWNER);
    await accountForTest(db, FRIEND);
  });

  it('arranges a group, its lobby league and the seats', async () => {
    const { groupId, leagueId } = await leagueForTest(db, {
      ownerId: OWNER,
      seats: [
        { userId: OWNER, teamId: 'team-gb' },
        { userId: FRIEND, teamId: 'team-kc' },
      ],
    });

    const [league] = await rowsForTest<{ status: string; group_id: string }>(
      db,
      sql`select status, group_id from leagues where id = ${leagueId}`
    );
    const seats = await rowsForTest(
      db,
      sql`select 1 from league_seats where league_id = ${leagueId}`
    );
    const members = await rowsForTest(
      db,
      sql`select 1 from group_members where group_id = ${groupId}`
    );
    expect(league).toEqual({ status: 'lobby', group_id: groupId });
    expect(seats).toHaveLength(2);
    expect(members).toHaveLength(2);
  });
});
