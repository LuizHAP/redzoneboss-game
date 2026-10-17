import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { resetTutorial } from './resetTutorial';

import { signInForTest } from '@game/server/testing/testSession';
import { PLAYER_B, rowsOf, twoPlayersForTest } from '@game/server/testing/twoPlayersForTest';

describe("resetting the player's tutorial", () => {
  let db: Database;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
  });

  it("clears the signed-in player's progress", async () => {
    signInForTest(PLAYER_B);

    expect(await resetTutorial()).toEqual({ ok: true, data: null });
    expect((await rowsOf(db, PLAYER_B)).settings).toMatchObject({
      tutorialProgress: '{}',
      lastTutorialStep: '',
    });
  });

  it('refuses without a session and changes nothing', async () => {
    const before = await rowsOf(db, PLAYER_B);

    expect(await resetTutorial()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
  });
});
