import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { updateProfile } from './updateProfile';

import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe("updating the player's profile", () => {
  let db: Database;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
  });

  it("changes the signed-in player's name, whatever player the request names", async () => {
    signInForTest(PLAYER_A);
    const before = await rowsOf(db, PLAYER_B);

    const result = await updateProfile({
      username: 'coach_a',
      displayName: 'Coach A',
      email: null,
      id: PLAYER_B,
    } as never);

    expect(result).toMatchObject({
      ok: true,
      data: { id: PLAYER_A, username: 'coach_a', displayName: 'Coach A' },
    });
    expect((await rowsOf(db, PLAYER_A)).user).toMatchObject({
      username: 'coach_a',
      displayName: 'Coach A',
      email: `${PLAYER_A}@example.test`,
    });
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
  });

  it("refuses another player's username", async () => {
    signInForTest(PLAYER_A);
    const takenName = (await rowsOf(db, PLAYER_B)).user!.username;

    expect(await updateProfile({ username: takenName })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: `Username '${takenName}' is already taken`,
    });
  });

  it('refuses a username longer than the table takes', async () => {
    signInForTest(PLAYER_A);

    expect(await updateProfile({ username: 'a'.repeat(21) })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: 'Username must be 20 characters or less',
    });
  });

  it('refuses without a session and changes nothing', async () => {
    const before = await rowsOf(db, PLAYER_A);

    expect(await updateProfile({ displayName: 'Nobody' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(await rowsOf(db, PLAYER_A)).toEqual(before);
  });
});
