import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { chooseTeam } from './chooseTeam';
import { leaveTeam } from './leaveTeam';

import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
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
    await makeAdminForTest(db, PLAYER_A);
  });

  it("starts the signed-in player's career with the team, whatever player the request names", async () => {
    signInForTest(PLAYER_A);
    await leaveTeam();
    const before = await rowsOf(db, PLAYER_B);
    const careerOfB = await readActiveCareer(db, PLAYER_B);

    const result = await chooseTeam({ teamId: teamIds[2]!, userId: PLAYER_B } as never);

    expect(result).toMatchObject({ ok: true, data: { id: teamIds[2] } });
    const career = await readActiveCareer(db, PLAYER_A);
    expect(career?.teamId).toBe(teamIds[2]);
    const [season] = await db.select().from(seasons).where(eq(seasons.id, career!.seasonId));
    expect(season).toMatchObject({ careerId: career!.id, currentWeek: 1 });
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
    expect(await readActiveCareer(db, PLAYER_B)).toEqual(careerOfB);
    expect(serverEventsForTest('franchise_chosen')).toEqual([
      {
        person: expect.objectContaining({ authUserId: PLAYER_A, teamId: teamIds[2] }),
        event: 'franchise_chosen',
        properties: { team_id: teamIds[2], team: expect.stringMatching(/^[A-Z]{2,3}$/) },
      },
    ]);
  });

  it('changes franchise from the change screen: the career is archived and a new one starts', async () => {
    signInForTest(PLAYER_A);
    const first = (await readActiveCareer(db, PLAYER_A))!;

    expect(await chooseTeam({ teamId: teamIds[2]! })).toMatchObject({
      ok: true,
      data: { id: teamIds[2] },
    });

    const second = await readActiveCareer(db, PLAYER_A);
    expect(second).toMatchObject({ teamId: teamIds[2] });
    expect(second?.id).not.toBe(first.id);
    const [archived] = await db.select().from(careers).where(eq(careers.id, first.id));
    expect(archived?.status).toBe('ended');
  });

  it('keeps the career when the player chooses its own team again', async () => {
    signInForTest(PLAYER_A);
    const career = await readActiveCareer(db, PLAYER_A);

    expect(await chooseTeam({ teamId: career!.teamId })).toMatchObject({ ok: true });

    expect(await readActiveCareer(db, PLAYER_A)).toEqual(career);
    expect(await db.select().from(careers).where(eq(careers.userId, PLAYER_A))).toHaveLength(1);
  });

  it('refuses a team that does not exist and starts nothing', async () => {
    signInForTest(PLAYER_A);
    await leaveTeam();

    expect(await chooseTeam({ teamId: 'no-such-team' })).toEqual({
      ok: false,
      error: 'invalid_input',
      message: 'That team does not exist',
    });
    expect(await readActiveCareer(db, PLAYER_A)).toBeNull();
    expect(serverEventsForTest('franchise_chosen')).toEqual([]);
  });

  it('refuses without a session and changes nothing', async () => {
    const career = await readActiveCareer(db, PLAYER_A);

    expect(await chooseTeam({ teamId: teamIds[2]! })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect(await readActiveCareer(db, PLAYER_A)).toEqual(career);
  });
});
