import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadHubSnapshot } from './hubSnapshotService';
import { accountForTest } from '../../testing/accountForTest';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { startedLeagueForTest } from '../../testing/leagueForTest';

const A = '5c1a0000-0000-4000-8000-000000001ba1';
const B = '5c1a0000-0000-4000-8000-000000001ba2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

describe('loadHubSnapshot for a league world', () => {
  it('has no job, press, market, renewals, draft or trade block, while a solo career has them', async () => {
    const solo = await careerSeasonForTest(db, 'team-sf');
    await accountForTest(db, A);
    await accountForTest(db, B);
    const world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });

    const own = await loadHubSnapshot(db, solo.teamId, solo.seasonId);
    const hub = await loadHubSnapshot(db, 'team-kc', world.seasonId);

    expect(own?.draft).not.toBeUndefined();
    expect(hub?.team.id).toBe('team-kc');
    const base = await loadHubSnapshot(db, 'team-kc');
    expect(hub?.job).toEqual(base?.job);
    expect(hub?.market).toEqual(base?.market);
    expect(hub?.press).toBeNull();
    expect(hub?.draft).toBeNull();
    expect(hub?.renewals).toBeNull();
    expect(hub?.tradeProposals).toBeNull();
  });
});
