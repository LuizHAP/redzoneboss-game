import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { deleteCareers } from '@endzone/league/services/career/deleteCareers';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { countRowsForTest } from '@endzone/league/testing/countRowsForTest';
import { rowsForTest } from '@endzone/league/testing/rowsForTest';
import { eq, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetSeason } from './resetSeason';

import {
  adminsWithCareersForTest,
  CAREER_ADMIN,
  CAREER_PLAYER,
  careerRowsForTest,
  SECOND_ADMIN,
} from '@game/server/testing/adminCareerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest, signOutForTest } from '@game/server/testing/testSession';

describe('resetting the season', () => {
  let db: Database;

  beforeEach(async () => {
    db = await adminsWithCareersForTest();
    vi.stubEnv('NODE_ENV', 'production');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const careersOf = (userId: string) => db.select().from(careers).where(eq(careers.userId, userId));

  it('starts one fresh career with the same team, at week 1, in production', async () => {
    const old = (await readActiveCareer(db, CAREER_ADMIN))!;
    const player = await careerRowsForTest(db, CAREER_PLAYER);
    const otherAdmin = await careerRowsForTest(db, SECOND_ADMIN);
    signInForTest(CAREER_ADMIN);

    const result = await resetSeason();

    const fresh = (await readActiveCareer(db, CAREER_ADMIN))!;
    expect(result).toEqual({ ok: true, data: { seasonId: fresh.seasonId } });
    expect(refresh).not.toHaveBeenCalled();
    expect(fresh.id).not.toBe(old.id);
    expect(fresh.teamId).toBe('team-gb');
    expect(await careersOf(CAREER_ADMIN)).toEqual([
      expect.objectContaining({ id: fresh.id, status: 'active' }),
    ]);
    const [season] = await db.select().from(seasons).where(eq(seasons.id, fresh.seasonId));
    expect(season).toMatchObject({ currentWeek: 1, status: 'regular' });
    const [leftOfOld] = await rowsForTest<{ total: number }>(
      db,
      sql`select (select count(*) from seasons where career_id = ${old.id})::int
        + (select count(*) from career_game_points where career_id = ${old.id})::int
        + (select count(*) from career_trades where career_id = ${old.id})::int as total`
    );
    expect(leftOfOld!.total).toBe(0);
    expect(await careerRowsForTest(db, CAREER_PLAYER)).toEqual(player);
    expect(await careerRowsForTest(db, SECOND_ADMIN)).toEqual(otherAdmin);
  });

  it('sends the event for the reset season tool with the team the new career starts with', async () => {
    const old = (await readActiveCareer(db, CAREER_ADMIN))!;
    signInForTest(CAREER_ADMIN);

    await resetSeason();

    expect(serverEventsForTest('admin_career_restarted')).toEqual([
      expect.objectContaining({
        properties: expect.objectContaining({
          tool: 'reset_season',
          career_id: old.id,
          team_id: 'team-gb',
          careers_deleted: 2,
        }),
      }),
    ]);
  });

  it('refuses a player who is not an admin and a visitor, changing nothing', async () => {
    const before = await countRowsForTest(db);
    signInForTest(CAREER_PLAYER);
    expect(await resetSeason()).toMatchObject({ ok: false, error: 'not_allowed' });
    signOutForTest();
    expect(await resetSeason()).toEqual({ ok: false, error: 'not_signed_in' });

    expect(await countRowsForTest(db)).toEqual(before);
    expect(serverEventsForTest('admin_career_restarted')).toEqual([]);
  });

  it('refuses an admin with no career', async () => {
    await deleteCareers(db, CAREER_ADMIN);
    const before = await countRowsForTest(db);
    signInForTest(CAREER_ADMIN);

    expect(await resetSeason()).toMatchObject({ ok: false, error: 'not_allowed' });

    expect(await countRowsForTest(db)).toEqual(before);
  });

  it('refuses while the career is being fast-forwarded', async () => {
    const old = (await readActiveCareer(db, CAREER_ADMIN))!;
    const now = new Date();
    await takeMark(
      db,
      old.id,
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

    expect(await resetSeason()).toMatchObject({ ok: false, error: 'career_busy' });

    expect(await countRowsForTest(db)).toEqual(before);
  });

  it('resets a career whose coach was dismissed', async () => {
    const old = (await readActiveCareer(db, CAREER_ADMIN))!;
    await db.execute(
      sql`update career_dismissals set resolved_at = null where career_id = ${old.id}`
    );
    signInForTest(CAREER_ADMIN);

    expect(await resetSeason()).toMatchObject({ ok: true });
    expect((await readActiveCareer(db, CAREER_ADMIN))?.id).not.toBe(old.id);
  });
});
