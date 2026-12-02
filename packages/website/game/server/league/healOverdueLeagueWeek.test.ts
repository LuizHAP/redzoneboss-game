import { leagueWeekCloses } from '@endzone/database/schema/leagues';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { completeWeeksForTest, startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { healOverdueLeagueWeek } from './healOverdueLeagueWeek';

import { requirePlayer } from '@game/server/session/requirePlayer';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const scheduled = vi.hoisted(() => ({ tasks: [] as (() => unknown)[] }));
vi.mock('next/server', () => ({
  after: (task: () => unknown) => {
    scheduled.tasks.push(task);
  },
}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));

const A = '7a1c2b3a-0000-4000-8000-0000000000a9';
const B = '7a1c2b3a-0000-4000-8000-0000000000aa';

describe('healing an overdue league week', () => {
  let db: Database;
  let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

  beforeEach(async () => {
    scheduled.tasks = [];
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
    await completeWeeksForTest(db, world.seasonId);
  });

  const overdue = () =>
    db.execute(
      sql`update leagues set deadline_at = now() - interval '1 minute' where id = ${world.leagueId}`
    );
  const week = async () =>
    (await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]!.currentWeek;
  const league = { id: '', deadlineAt: null as string | null };

  it('closes an overdue week once and sends league_week_closed with the owner account', async () => {
    await db.execute(
      sql`update games set status = 'scheduled', home_score = 0, away_score = 0
          where season_id = ${world.seasonId} and week = 1
            and (home_team_id in ('team-gb', 'team-kc') or away_team_id in ('team-gb', 'team-kc'))`
    );
    await overdue();
    league.id = world.leagueId;

    const results = await Promise.all([
      healOverdueLeagueWeek(league),
      healOverdueLeagueWeek(league),
    ]);

    expect(results.filter((result) => result.closed)).toHaveLength(1);
    expect(await week()).toBe(2);
    expect(await db.select().from(leagueWeekCloses)).toHaveLength(1);
    expect(serverEventsForTest('league_week_closed')).toEqual([
      {
        person: { authUserId: A },
        event: 'league_week_closed',
        properties: {
          group_id: world.groupId,
          week: 1,
          via: 'deadline',
          humans: 2,
          humans_ready: 0,
          ai_played: 2,
        },
      },
    ]);
  });

  it('does nothing before the deadline', async () => {
    league.id = world.leagueId;

    expect(await healOverdueLeagueWeek(league)).toEqual({ closed: false });
    expect(await week()).toBe(1);
  });

  it('is scheduled after the response by a page read, which does not wait for the close', async () => {
    await overdue();
    signInForTest(A);

    await requirePlayer('/play/dashboard');

    expect(await week()).toBe(1);
    expect(scheduled.tasks).toHaveLength(1);
    await scheduled.tasks[0]!();
    expect(await week()).toBe(2);
  });

  it('is not scheduled by a read before the deadline', async () => {
    signInForTest(A);

    await requirePlayer('/play/dashboard');

    expect(scheduled.tasks).toEqual([]);
  });
});
