import { leagueSeats } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { switchWorld } from './switchWorld';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const A = '7a1c2b3a-0000-4000-8000-0000000000e7';
const B = '7a1c2b3a-0000-4000-8000-0000000000e8';

describe('switching worlds', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, A, 'team-sf');
    await signUpForTest(db, B);
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
  });

  it('switches to the solo career and back', async () => {
    signInForTest(A);

    expect(await switchWorld({ world: 'solo' })).toEqual({ ok: true, data: { world: 'solo' } });
    expect((await db.select().from(leagueSeats)).find((seat) => seat.userId === A)?.playing).toBe(
      false
    );
    expect(await switchWorld({ world: 'league' })).toEqual({ ok: true, data: { world: 'league' } });
  });

  it('refuses solo for a member with no solo career, with its text', async () => {
    signInForTest(B);

    expect(await switchWorld({ world: 'solo' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('no_solo_career'),
      code: 'no_solo_career',
    });
  });
});
