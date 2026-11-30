import { users } from '@endzone/database/schema/users';
import type { GuidedGameState } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { replayGuidedGame } from './replayGuidedGame';

import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe('asking for the guided first game again', () => {
  let db: Database;

  const setState = (userId: string, guidedGame: GuidedGameState) =>
    db.update(users).set({ guidedGame }).where(eq(users.id, userId));
  const stateOf = async (userId: string) => (await rowsOf(db, userId)).user?.guidedGame;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
  });

  it("sets a done account's trail due again as a replay, and no other account's", async () => {
    await setState(PLAYER_B, 'done');
    await setState(PLAYER_A, 'done');
    signInForTest(PLAYER_B);

    expect(await replayGuidedGame()).toEqual({ ok: true, data: null });
    expect(await stateOf(PLAYER_B)).toBe('replay');
    expect(await stateOf(PLAYER_A)).toBe('done');
  });

  it.each<GuidedGameState>(['due', 'replay'])('leaves a %s account as it is', async (state) => {
    await setState(PLAYER_B, state);
    signInForTest(PLAYER_B);

    expect(await replayGuidedGame()).toEqual({ ok: true, data: null });
    expect(await stateOf(PLAYER_B)).toBe(state);
  });

  it('refuses without a session and changes nothing', async () => {
    await setState(PLAYER_B, 'done');

    expect(await replayGuidedGame()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(await stateOf(PLAYER_B)).toBe('done');
  });
});
