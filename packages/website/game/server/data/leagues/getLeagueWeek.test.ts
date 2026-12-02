import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getLeagueWeek } from './getLeagueWeek';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';

const A = '7a1c2b3a-0000-4000-8000-0000000000c9';
const B = '7a1c2b3a-0000-4000-8000-0000000000ca';
const SOLO = '7a1c2b3a-0000-4000-8000-0000000000cb';

describe('the league week reader', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    await signUpForTest(db, SOLO, 'team-dal');
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
  });

  it('reads the week for a member of a running league', async () => {
    const week = await getLeagueWeek(await playerForTest(A));

    expect(week).toMatchObject({ week: 1, own: { teamId: 'team-gb' } });
    expect(week?.seats).toHaveLength(2);
  });

  it('answers null for a solo career', async () => {
    expect(await getLeagueWeek(await playerForTest(SOLO))).toBeNull();
  });
});
