import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadLeaguePage } from './loadLeaguePage';
import { accountForTest } from '../../testing/accountForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-000000000aa1';
const ANN = '5c1a0000-0000-4000-8000-000000000aa2';

let db: Database;
let groupId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER, ANN]) await accountForTest(db, id);
  await db.update(users).set({ username: 'dono_punt' }).where(eq(users.id, OWNER));
  await db.update(users).set({ username: 'ana_blitz' }).where(eq(users.id, ANN));
  ({ groupId } = await leagueForTest(db, {
    ownerId: OWNER,
    memberIds: [ANN],
    seats: [{ userId: OWNER, teamId: 'team-gb' }],
  }));
});

describe('loadLeaguePage', () => {
  it('shows the member with no club the picker state: 32 clubs, the taken one marked', async () => {
    const page = await loadLeaguePage(db, { userId: ANN, groupId });

    expect(page).toMatchObject({
      status: 'lobby',
      owner: false,
      ownSeat: null,
      hasSoloCareer: false,
    });
    expect(page?.clubs).toHaveLength(32);
    expect(page?.clubs.find((club) => club.teamId === 'team-gb')?.heldBy).toBe('dono_punt');
    expect(page?.clubs.filter((club) => club.heldBy !== null)).toHaveLength(1);
  });

  it('lists every member, "sem clube" as a null club, with usernames only', async () => {
    const page = await loadLeaguePage(db, { userId: OWNER, groupId });

    expect(page?.owner).toBe(true);
    expect(page?.seats).toEqual([
      expect.objectContaining({ username: 'dono_punt', teamId: 'team-gb', you: true }),
      expect.objectContaining({ username: 'ana_blitz', teamId: null, you: false }),
    ]);
    expect(page?.ownSeat).toEqual({ teamId: 'team-gb', playing: true });
    expect(JSON.stringify(page)).not.toContain('@');
    expect(JSON.stringify(page)).not.toContain(ANN);
    expect(JSON.stringify(page)).not.toContain(OWNER);
  });
});
