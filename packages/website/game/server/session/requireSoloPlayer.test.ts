import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { requireSoloPlayer } from './requirePlayer';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const MEMBER = '7a1c2b3a-0000-4000-8000-0000000000c1';
const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000c2';
const SOLO = '7a1c2b3a-0000-4000-8000-0000000000c3';
const NO_CAREER = '7a1c2b3a-0000-4000-8000-0000000000c4';

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

describe('requireSoloPlayer', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, MEMBER, 'team-gb');
    await signUpForTest(db, FRIEND);
    await signUpForTest(db, SOLO, 'team-dal');
    await signUpForTest(db, NO_CAREER);
    await startedLeagueForTest(db, {
      ownerId: MEMBER,
      seats: [
        { userId: MEMBER, teamId: 'team-kc' },
        { userId: FRIEND, teamId: 'team-sf' },
      ],
    });
  });

  it('sends a league member to the Central', async () => {
    signInForTest(MEMBER);

    await expect(requireSoloPlayer('/play/market')).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('lets a solo player through', async () => {
    signInForTest(SOLO);

    expect(await requireSoloPlayer('/play/market')).toMatchObject({ teamId: 'team-dal' });
  });

  it('still sends an account with no career to the franchise page', async () => {
    signInForTest(NO_CAREER);

    await expect(requireSoloPlayer('/play/market')).rejects.toEqual(redirectTo('/play/franchise'));
  });
});
