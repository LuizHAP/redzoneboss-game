import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { countRowsForTest } from '@endzone/league/testing/countRowsForTest';
import { eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { chooseTeam } from './chooseTeam';
import { leaveTeam } from './leaveTeam';

import {
  adminsWithCareersForTest,
  CAREER_ADMIN,
  CAREER_PLAYER,
  careerRowsForTest,
  SECOND_ADMIN,
} from '@game/server/testing/adminCareerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest, signOutForTest } from '@game/server/testing/testSession';

describe('changing team', () => {
  let db: Database;

  beforeEach(async () => {
    db = await adminsWithCareersForTest();
    vi.stubEnv('NODE_ENV', 'production');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const careersOf = (userId: string) => db.select().from(careers).where(eq(careers.userId, userId));

  it("deletes every career of the admin in production, not archives it, and nobody else's", async () => {
    const otherAdmin = await careerRowsForTest(db, SECOND_ADMIN);
    const player = await careerRowsForTest(db, CAREER_PLAYER);
    signInForTest(CAREER_ADMIN);

    expect(await leaveTeam()).toEqual({ ok: true, data: null });
    expect(refresh).not.toHaveBeenCalled();

    expect(await careersOf(CAREER_ADMIN)).toEqual([]);
    expect(await careerRowsForTest(db, SECOND_ADMIN)).toEqual(otherAdmin);
    expect(await careerRowsForTest(db, CAREER_PLAYER)).toEqual(player);
  });

  it('lets the admin choose a franchise again, which starts a new career at week 1', async () => {
    signInForTest(CAREER_ADMIN);
    const first = (await readActiveCareer(db, CAREER_ADMIN))!;
    await leaveTeam();

    expect(await chooseTeam({ teamId: 'team-sf' })).toMatchObject({ ok: true });

    const second = await readActiveCareer(db, CAREER_ADMIN);
    expect(second).toMatchObject({ teamId: 'team-sf' });
    expect(second?.id).not.toBe(first.id);
  });

  it('sends the event for the change team tool', async () => {
    signInForTest(CAREER_ADMIN);

    await leaveTeam();

    expect(serverEventsForTest('admin_career_restarted')).toEqual([
      expect.objectContaining({
        properties: expect.objectContaining({ tool: 'change_team', team_id: 'team-gb' }),
      }),
    ]);
  });

  it('refuses a player who is not an admin, a visitor and an admin with no career, changing nothing', async () => {
    const before = await countRowsForTest(db);
    signInForTest(CAREER_PLAYER);
    expect(await leaveTeam()).toMatchObject({ ok: false, error: 'not_allowed' });
    signOutForTest();
    expect(await leaveTeam()).toEqual({ ok: false, error: 'not_signed_in' });
    expect(await countRowsForTest(db)).toEqual(before);

    signInForTest(CAREER_ADMIN);
    await leaveTeam();
    const afterDelete = await countRowsForTest(db);
    expect(await leaveTeam()).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await countRowsForTest(db)).toEqual(afterDelete);
    expect(serverEventsForTest('admin_career_restarted')).toHaveLength(1);
  });
});
