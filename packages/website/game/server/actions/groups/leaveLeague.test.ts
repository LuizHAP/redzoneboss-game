import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { completeWeeksForTest, startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { leaveGroup } from './leaveGroup';
import { removeGroupMember } from './removeGroupMember';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const A = '7a1c2b3a-0000-4000-8000-0000000000e9';
const B = '7a1c2b3a-0000-4000-8000-0000000000ea';

describe('a human leaving a league the others are ready in', () => {
  let db: Database;
  let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

  const week = async () =>
    (await db.select().from(seasons).where(eq(seasons.id, world.seasonId)))[0]!.currentWeek;

  beforeEach(async () => {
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
    await db.execute(sql`update league_seats set ready_week = 1 where user_id = ${A}`);
  });

  it('closes the week when the one human left waiting was the one who left', async () => {
    signInForTest(B);

    expect(await leaveGroup({ groupId: world.groupId })).toEqual({
      ok: true,
      data: { groupDeleted: false },
    });

    expect(await week()).toBe(2);
    expect(serverEventsForTest('league_week_closed')).toHaveLength(1);
  });

  it('closes the week when the owner removes the human the week waited for', async () => {
    signInForTest(A);

    expect(await removeGroupMember({ groupId: world.groupId, memberId: B })).toEqual({
      ok: true,
      data: { memberCount: 1 },
    });

    expect(await week()).toBe(2);
  });
});
