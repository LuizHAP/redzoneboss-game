import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { accountForTest } from '@endzone/league/testing/accountForTest';
import { countRowsForTest } from '@endzone/league/testing/countRowsForTest';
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

const OTHER = '7a1c2b3a-0000-4000-8000-0000000000cc';
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
let seeded = 0;

async function seedEndedCareers(
  db: Database,
  userId: string,
  count: number,
  ago: number
): Promise<void> {
  const at = new Date(Date.now() - ago).toISOString();
  await db.insert(careers).values(
    Array.from({ length: count }, () => ({
      id: `career-seeded-${++seeded}`,
      userId,
      teamId: 'team-buf',
      status: 'ended' as const,
      startedAt: at,
      endedAt: at,
    }))
  );
}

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

  describe('career start limits', () => {
    it('refuses a non-admin with 5 careers in 24 hours, writes nothing and says when to retry', async () => {
      signInForTest(PLAYER_B);
      await seedEndedCareers(db, PLAYER_B, 4, 20 * HOUR);
      const career = await readActiveCareer(db, PLAYER_B);
      const before = await countRowsForTest(db);

      expect(await chooseTeam({ teamId: teamIds[2]! })).toEqual({
        ok: false,
        error: 'not_allowed',
        message: 'You started 5 franchises in the last 24 hours. Try again in about 4 hours.',
      });

      expect(await countRowsForTest(db)).toEqual(before);
      expect(await readActiveCareer(db, PLAYER_B)).toEqual(career);
      expect(serverEventsForTest('career_limit_reached')).toEqual([
        {
          person: expect.objectContaining({ authUserId: PLAYER_B }),
          event: 'career_limit_reached',
          properties: { scope: 'account' },
        },
      ]);
      expect(serverEventsForTest('franchise_chosen')).toEqual([]);
    });

    it('refuses a non-admin once 200 careers started in the hour across the game', async () => {
      await accountForTest(db, OTHER);
      await seedEndedCareers(db, OTHER, 199, 20 * MINUTE);
      signInForTest(PLAYER_B);
      const before = await countRowsForTest(db);

      expect(await chooseTeam({ teamId: teamIds[2]! })).toEqual({
        ok: false,
        error: 'not_allowed',
        message: 'Too many new franchises are starting right now. Try again in about 40 minutes.',
      });

      expect(await countRowsForTest(db)).toEqual(before);
      expect(serverEventsForTest('career_limit_reached')).toEqual([
        expect.objectContaining({ properties: { scope: 'game' } }),
      ]);
    });

    it('never refuses an admin, past both limits', async () => {
      await accountForTest(db, OTHER);
      await seedEndedCareers(db, OTHER, 200, 20 * MINUTE);
      await seedEndedCareers(db, PLAYER_A, 5, 10 * HOUR);
      signInForTest(PLAYER_A);

      expect(await chooseTeam({ teamId: teamIds[2]! })).toMatchObject({ ok: true });

      expect(await readActiveCareer(db, PLAYER_A)).toMatchObject({ teamId: teamIds[2] });
      expect(serverEventsForTest('career_limit_reached')).toEqual([]);
    });
  });
});
