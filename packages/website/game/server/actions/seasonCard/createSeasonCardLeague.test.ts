import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSeasonCard } from './createSeasonCard';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const A = '7a1c2b3a-0000-4000-8000-0000000000f9';
const B = '7a1c2b3a-0000-4000-8000-0000000000fa';

describe('a season card from a league world', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
  });

  it('is not made for a league member', async () => {
    signInForTest(A);

    expect(await createSeasonCard()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('solo_only'),
    });
  });
});
