import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { leaveTeam } from './leaveTeam';

import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe('leaving the team', () => {
  let db: Database;
  let teamIds: string[];

  beforeEach(async () => {
    ({ db, teamIds } = await twoPlayersForTest());
  });

  it("clears only the signed-in player's team", async () => {
    signInForTest(PLAYER_A);
    const before = await rowsOf(db, PLAYER_B);

    expect(await leaveTeam()).toEqual({ ok: true, data: null });
    expect((await rowsOf(db, PLAYER_A)).user?.favoriteTeamId).toBeNull();
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
  });

  it('refuses without a session and changes nothing', async () => {
    expect(await leaveTeam()).toEqual({ ok: false, error: 'not_signed_in' });
    expect((await rowsOf(db, PLAYER_A)).user?.favoriteTeamId).toBe(teamIds[0]);
  });
});
