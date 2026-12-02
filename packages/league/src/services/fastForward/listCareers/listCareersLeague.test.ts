import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { listCareers } from './listCareers';
import { accountForTest } from '../../../testing/accountForTest';
import { startedLeagueForTest } from '../../../testing/leagueForTest';
import { startCareer } from '../../career/startCareer';

const A = '5c1a0000-0000-4000-8000-000000003ba1';
const B = '5c1a0000-0000-4000-8000-000000003ba2';
const SOLO = '5c1a0000-0000-4000-8000-000000003ba3';

describe('the careers an admin can fast-forward', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    for (const id of [A, B, SOLO]) await accountForTest(db, id);
  });

  it('never lists a league world', async () => {
    const own = await startCareer(db, SOLO, 'team-sf');
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });

    const listed = await listCareers(db, new Date());

    expect(listed.map((career) => career.careerId)).toEqual([own.id]);
  });
});
