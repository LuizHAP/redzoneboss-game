import { groups } from '@endzone/database/schema/groups';
import { leagues } from '@endzone/database/schema/leagues';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { describe, expect, it, vi } from 'vitest';

import { createLeague } from './createLeague';
import { accountForTest } from '../../testing/accountForTest';

vi.mock('../../repositories/leagues/leagueSeatRows', async (original) => ({
  ...(await original<typeof import('../../repositories/leagues/leagueSeatRows')>()),
  insertSeat: async () => {
    throw new Error('the seat could not be written');
  },
}));

const OWNER = '5c1a0000-0000-4000-8000-0000000007b1';

describe('createLeague when a step after the group fails', () => {
  it('rolls the group and the league back', async () => {
    const db = await createTestDatabase();
    await accountForTest(db, OWNER);

    await expect(
      createLeague(db, {
        userId: OWNER,
        name: 'Os Amigos',
        deadlineMinutes: 1260,
        timeZone: 'UTC',
        teamId: 'team-gb',
        admin: false,
        usernameChosen: true,
      })
    ).rejects.toThrow('the seat could not be written');

    expect(await db.select().from(groups)).toEqual([]);
    expect(await db.select().from(leagues)).toEqual([]);
  });
});
