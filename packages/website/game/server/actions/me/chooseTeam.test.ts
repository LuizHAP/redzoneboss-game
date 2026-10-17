import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { chooseTeam } from './chooseTeam';

import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe('choosing a team', () => {
  let db: Database;
  let teamIds: string[];

  beforeEach(async () => {
    ({ db, teamIds } = await twoPlayersForTest());
  });

  it("sets the signed-in player's team, whatever player the request names", async () => {
    signInForTest(PLAYER_A);
    const before = await rowsOf(db, PLAYER_B);

    const result = await chooseTeam({ teamId: teamIds[2]!, userId: PLAYER_B } as never);

    expect(result).toMatchObject({ ok: true, data: { id: teamIds[2] } });
    expect((await rowsOf(db, PLAYER_A)).user?.favoriteTeamId).toBe(teamIds[2]);
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
  });

  it('refuses a team that does not exist and changes nothing', async () => {
    signInForTest(PLAYER_A);

    expect(await chooseTeam({ teamId: 'no-such-team' })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: 'That team does not exist',
    });
    expect((await rowsOf(db, PLAYER_A)).user?.favoriteTeamId).toBe(teamIds[0]);
  });

  it('refuses without a session and changes nothing', async () => {
    expect(await chooseTeam({ teamId: teamIds[2]! })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect((await rowsOf(db, PLAYER_A)).user?.favoriteTeamId).toBe(teamIds[0]);
  });
});
