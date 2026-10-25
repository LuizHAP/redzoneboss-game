import { beforeEach, describe, expect, it } from 'vitest';

import { recordSignIn } from './recordSignIn';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const PLAYER = '7a1c2b3a-0000-4000-8000-000000000031';

describe('counting an email sign-in', () => {
  beforeEach(async () => {
    await signUpForTest(await openServerTestDatabase(), PLAYER);
  });

  it('counts the signed-in player as signed in with email', async () => {
    signInForTest(PLAYER);

    expect(await recordSignIn()).toEqual({ ok: true, data: null });
    expect(serverEventsForTest('game_login')).toEqual([
      {
        person: expect.objectContaining({ authUserId: PLAYER }),
        event: 'game_login',
        properties: { method: 'email' },
      },
    ]);
  });

  it('counts nothing without a session', async () => {
    expect(await recordSignIn()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(serverEventsForTest('game_login')).toEqual([]);
  });
});
