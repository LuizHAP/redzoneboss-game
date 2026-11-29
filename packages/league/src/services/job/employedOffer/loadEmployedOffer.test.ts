import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadEmployedOffer } from './loadEmployedOffer';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../../testing/employedOfferForTest';

let db: Database;
let careerId: string;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  careerId = career.id;
  seasonId = career.seasonId;
});

describe('loadEmployedOffer', () => {
  it.each(['waiting', 'taken'] as const)('returns a %s offer as a view', async (status) => {
    const row = await employedOfferForTest(db, careerId, seasonId, { status });

    const view = await loadEmployedOffer(db, careerId, seasonId);

    expect(view).toMatchObject({
      id: row.id,
      status,
      strengthRank: 4,
      record: { wins: 3, losses: 14, ties: 0 },
      goal: 'contend',
      team: { id: 'team-kc', conference: 'AFC', division: 'West' },
      currentTeam: { id: 'team-gb' },
    });
  });

  it.each(['declined', 'expired'] as const)('returns null for a %s offer', async (status) => {
    await employedOfferForTest(db, careerId, seasonId, { status });

    expect(await loadEmployedOffer(db, careerId, seasonId)).toBeNull();
  });

  it('returns null when there is no offer', async () => {
    expect(await loadEmployedOffer(db, careerId, seasonId)).toBeNull();
  });
});
