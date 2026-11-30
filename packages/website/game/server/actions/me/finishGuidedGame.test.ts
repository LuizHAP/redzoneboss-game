import { users } from '@endzone/database/schema/users';
import type { GuidedGameState } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finishGuidedGame } from './finishGuidedGame';

import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe('finishing the guided first game', () => {
  let db: Database;

  const setState = (userId: string, guidedGame: GuidedGameState) =>
    db.update(users).set({ guidedGame }).where(eq(users.id, userId));
  const stateOf = async (userId: string) => (await rowsOf(db, userId)).user?.guidedGame;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
  });

  it.each<GuidedGameState>(['due', 'replay'])(
    "stores the signed-in account's trail as done from %s, and no other account's",
    async (from) => {
      await setState(PLAYER_B, from);
      await setState(PLAYER_A, from);
      signInForTest(PLAYER_B);

      expect(await finishGuidedGame()).toEqual({ ok: true, data: null });
      expect(await stateOf(PLAYER_B)).toBe('done');
      expect(await stateOf(PLAYER_A)).toBe(from);
    }
  );

  it('answers ok and keeps done when the trail is finished again', async () => {
    await setState(PLAYER_B, 'done');
    signInForTest(PLAYER_B);

    expect(await finishGuidedGame()).toEqual({ ok: true, data: null });
    expect(await stateOf(PLAYER_B)).toBe('done');
  });

  it('refuses without a session and changes nothing', async () => {
    expect(await finishGuidedGame()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(await stateOf(PLAYER_B)).toBe('due');
  });
});
