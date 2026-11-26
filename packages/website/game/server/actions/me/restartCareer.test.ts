import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { countRowsForTest } from '@endzone/league/testing/countRowsForTest';
import { eq, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { restartCareer } from './restartCareer';

import {
  adminsWithCareersForTest,
  CAREER_ADMIN,
  CAREER_PLAYER,
  careerRowsForTest,
  SECOND_ADMIN,
} from '@game/server/testing/adminCareerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

describe('restarting the career from zero', () => {
  let db: Database;

  beforeEach(async () => {
    db = await adminsWithCareersForTest();
    vi.stubEnv('NODE_ENV', 'production');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const careersOf = (userId: string) => db.select().from(careers).where(eq(careers.userId, userId));

  it("deletes the admin's careers in production and touches nobody else's", async () => {
    const active = (await readActiveCareer(db, CAREER_ADMIN))!;
    const otherAdmin = await careerRowsForTest(db, SECOND_ADMIN);
    const player = await careerRowsForTest(db, CAREER_PLAYER);
    signInForTest(CAREER_ADMIN);

    expect(await restartCareer()).toEqual({ ok: true, data: null });
    expect(refresh).not.toHaveBeenCalled();

    expect(await careersOf(CAREER_ADMIN)).toEqual([]);
    expect(await readActiveCareer(db, CAREER_ADMIN)).toBeNull();
    expect(await careerRowsForTest(db, SECOND_ADMIN)).toEqual(otherAdmin);
    expect(await careerRowsForTest(db, CAREER_PLAYER)).toEqual(player);
    expect(await restartCareer()).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(active.teamId).toBe('team-gb');
  });

  it('sends one event with the tool and where the career was', async () => {
    const active = (await readActiveCareer(db, CAREER_ADMIN))!;
    signInForTest(CAREER_ADMIN);

    await restartCareer();

    const events = serverEventsForTest('admin_career_restarted');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      person: { authUserId: CAREER_ADMIN, admin: true },
      properties: {
        tool: 'restart',
        career_id: active.id,
        team_id: 'team-gb',
        careers_deleted: 2,
        from_year: 2026,
        from_week: 1,
      },
    });
  });

  it('refuses a player who is not an admin, in production too, and changes nothing', async () => {
    const before = await countRowsForTest(db);
    signInForTest(CAREER_PLAYER);

    expect(await restartCareer()).toMatchObject({ ok: false, error: 'not_allowed' });

    expect(await countRowsForTest(db)).toEqual(before);
    expect(serverEventsForTest('admin_career_restarted')).toEqual([]);
  });

  it('refuses a visitor and changes nothing', async () => {
    const before = await countRowsForTest(db);

    expect(await restartCareer()).toEqual({ ok: false, error: 'not_signed_in' });

    expect(await countRowsForTest(db)).toEqual(before);
    expect(serverEventsForTest('admin_career_restarted')).toEqual([]);
  });

  it('refuses an admin with no career', async () => {
    signInForTest(CAREER_ADMIN);
    await restartCareer();
    const before = await countRowsForTest(db);

    expect(await restartCareer()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'There is no career to restart',
    });

    expect(await countRowsForTest(db)).toEqual(before);
    expect(serverEventsForTest('admin_career_restarted')).toHaveLength(1);
  });

  it('refuses while another admin is fast-forwarding the career', async () => {
    const active = (await readActiveCareer(db, CAREER_ADMIN))!;
    const now = new Date();
    await takeMark(
      db,
      active.id,
      {
        adminUserId: SECOND_ADMIN,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    const before = await countRowsForTest(db);
    signInForTest(CAREER_ADMIN);

    expect(await restartCareer()).toMatchObject({ ok: false, error: 'career_busy' });

    expect(await countRowsForTest(db)).toEqual(before);
    expect(serverEventsForTest('admin_career_restarted')).toEqual([]);
  });

  it('restarts a career whose coach was dismissed and has not taken an offer', async () => {
    const active = (await readActiveCareer(db, CAREER_ADMIN))!;
    await db.execute(
      sql`update career_dismissals set resolved_at = null where career_id = ${active.id}`
    );
    expect((await readActiveCareer(db, CAREER_ADMIN))?.dismissed).toBe(true);
    signInForTest(CAREER_ADMIN);

    expect(await restartCareer()).toEqual({ ok: true, data: null });

    expect(await careersOf(CAREER_ADMIN)).toEqual([]);
  });
});
