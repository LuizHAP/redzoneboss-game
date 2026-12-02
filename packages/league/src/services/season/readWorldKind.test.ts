import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { readWorldKind } from './readWorldKind';
import { accountForTest } from '../../testing/accountForTest';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { startedLeagueForTest } from '../../testing/leagueForTest';

const A = '5c1a0000-0000-4000-8000-000000000ba1';
const B = '5c1a0000-0000-4000-8000-000000000ba2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

describe('readWorldKind', () => {
  it('says a solo career is not a league', async () => {
    const solo = await careerSeasonForTest(db);

    expect(await readWorldKind(db, solo.id)).toEqual({ league: false });
  });

  it("lists the human clubs of a league's world", async () => {
    await accountForTest(db, A);
    await accountForTest(db, B);
    const world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-sf' },
        { userId: B, teamId: 'team-gb' },
      ],
    });

    expect(await readWorldKind(db, world.careerId)).toEqual({
      league: true,
      humanTeamIds: ['team-gb', 'team-sf'],
    });
  });
});
