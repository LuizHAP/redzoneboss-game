import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { completeWeeksForTest, startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { handleCloseDue } from './handleCloseDue';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

const A = '7a1c2b3a-0000-4000-8000-0000000000b9';
const TOKEN = 'cron-secret-token';

const post = (token?: string) =>
  handleCloseDue(
    new Request('http://localhost/api/internal/leagues/close-due', {
      method: 'POST',
      ...(token === undefined ? {} : { headers: { authorization: `Bearer ${token}` } }),
    })
  );

describe('the close-due handler', () => {
  let db: Database;
  let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

  const week = async () =>
    (await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]!.currentWeek;

  beforeEach(async () => {
    vi.stubEnv('LEAGUE_CRON_TOKEN', TOKEN);
    db = await openServerTestDatabase();
    await signUpForTest(db, A);
    world = await startedLeagueForTest(db, {
      ownerId: A,
      seats: [{ userId: A, teamId: 'team-gb' }],
    });
    await completeWeeksForTest(db, world.seasonId);
    await db.execute(
      sql`update leagues set deadline_at = now() - interval '1 minute' where id = ${world.leagueId}`
    );
  });

  it.each([undefined, 'wrong-token', ''])(
    'answers 401 and runs nothing for token %j',
    async (token) => {
      const response = await post(token);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe('');
      expect(await week()).toBe(1);
    }
  );

  it('answers 503 and opens nothing when the token is not set', async () => {
    vi.stubEnv('LEAGUE_CRON_TOKEN', '');

    expect((await post(TOKEN)).status).toBe(503);
    expect(await week()).toBe(1);
  });

  it('closes the due league and answers the counts only', async () => {
    const response = await post(TOKEN);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ closed: 1, pending: 0 });
    expect(await week()).toBe(2);
    expect(serverEventsForTest('league_week_closed')).toHaveLength(1);
  });
});
