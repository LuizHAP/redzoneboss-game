import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { CAREER_START_LIMITS, findCareerStartLimit } from './careerStartLimits';
import { startCareer } from './startCareer';
import { accountForTest } from '../../testing/accountForTest';
import { startedLeagueForTest } from '../../testing/leagueForTest';

const A = '5c1a0000-0000-4000-8000-000000003aa1';
const B = '5c1a0000-0000-4000-8000-000000003aa2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, A);
  await accountForTest(db, B);
});

describe('the career start limits with a friends league', () => {
  it('count no start for joining and playing a league, whose world belongs to no account', async () => {
    const now = new Date();
    for (let index = 0; index < CAREER_START_LIMITS.account.careers - 1; index += 1) {
      await startCareer(db, A, 'team-sf');
      await db.execute(sql`update careers set status = 'ended' where user_id = ${A}`);
    }
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });

    expect(await findCareerStartLimit(db, A, now)).toBeNull();
    expect(await findCareerStartLimit(db, B, now)).toBeNull();
  });
});
