import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { insertSeat, selectSeats } from './leagueSeatRows';
import { accountForTest } from '../../testing/accountForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000002a1';
const MEMBER = '5c1a0000-0000-4000-8000-0000000002a2';

let db: Database;
let leagueId: string;
let otherLeagueId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
  await accountForTest(db, MEMBER);
  leagueId = (
    await leagueForTest(db, { ownerId: OWNER, seats: [{ userId: OWNER, teamId: 'team-gb' }] })
  ).leagueId;
  otherLeagueId = (await leagueForTest(db, { ownerId: MEMBER })).leagueId;
});

describe('insertSeat', () => {
  it('returns the seat taken', async () => {
    const seat = await insertSeat(db, { leagueId, userId: MEMBER, teamId: 'team-kc' });

    expect(seat).toMatchObject({ leagueId, userId: MEMBER, teamId: 'team-kc', playing: true });
    expect((await selectSeats(db, leagueId)).map((row) => row.teamId).sort()).toEqual([
      'team-gb',
      'team-kc',
    ]);
  });

  it("returns null, and does not throw, on the club's unique violation", async () => {
    expect(await insertSeat(db, { leagueId, userId: MEMBER, teamId: 'team-gb' })).toBeNull();
  });

  it("returns null, and does not throw, on the account's unique violation", async () => {
    expect(
      await insertSeat(db, { leagueId: otherLeagueId, userId: OWNER, teamId: 'team-kc' })
    ).toBeNull();
  });
});
