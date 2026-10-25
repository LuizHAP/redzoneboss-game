import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { chooseUsername } from './chooseUsername';

import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

async function chosen(db: Database, userId: string) {
  const [row] = await db
    .select({ username: users.username, usernameChosen: users.usernameChosen })
    .from(users)
    .where(eq(users.id, userId));
  return row;
}

describe('choosing the username of an account a provider made', () => {
  let db: Database;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
    await db.update(users).set({ usernameChosen: false }).where(eq(users.id, PLAYER_A));
  });

  it("saves the signed-in player's name and stops asking, whatever player the request names", async () => {
    signInForTest(PLAYER_A);
    const before = await rowsOf(db, PLAYER_B);

    const result = await chooseUsername({ username: 'Coach_A', id: PLAYER_B } as never);

    expect(result).toEqual({ ok: true, data: { username: 'Coach_A' } });
    expect(await chosen(db, PLAYER_A)).toEqual({ username: 'Coach_A', usernameChosen: true });
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
    expect(serverEventsForTest('username_chosen')).toEqual([
      {
        person: expect.objectContaining({ authUserId: PLAYER_A }),
        event: 'username_chosen',
        properties: undefined,
      },
    ]);
  });

  it('refuses a name another player has, and keeps asking', async () => {
    signInForTest(PLAYER_A);
    const taken = (await chosen(db, PLAYER_B))!.username;

    const result = await chooseUsername({ username: taken });

    expect(result).toEqual({
      ok: false,
      error: 'invalid_input',
      message: `Username '${taken}' is already taken`,
    });
    expect((await chosen(db, PLAYER_A))!.usernameChosen).toBe(false);
    expect(serverEventsForTest('username_chosen')).toEqual([]);
  });

  it.each([
    ['too short', 'ab'],
    ['too long', 'a'.repeat(21)],
    ['with other characters', 'coach a!'],
  ])('refuses a name %s, with the rule it breaks', async (_case, username) => {
    signInForTest(PLAYER_A);

    const result = await chooseUsername({ username });

    expect(result).toMatchObject({
      ok: false,
      error: 'invalid_input',
      message: expect.any(String),
    });
    expect((await chosen(db, PLAYER_A))!.usernameChosen).toBe(false);
  });

  it('keeps the name the provider sign-up made when the player confirms it', async () => {
    signInForTest(PLAYER_A);
    const own = (await chosen(db, PLAYER_A))!.username;

    expect(await chooseUsername({ username: own })).toEqual({ ok: true, data: { username: own } });
    expect((await chosen(db, PLAYER_A))!.usernameChosen).toBe(true);
  });
});
