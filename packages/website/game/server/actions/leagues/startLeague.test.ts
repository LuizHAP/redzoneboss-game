import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { leagueForTest } from '@endzone/league/testing/leagueForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { startLeague } from './startLeague';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000e5';
const OTHER = '7a1c2b3a-0000-4000-8000-0000000000e6';

describe('starting a league', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, FRIEND);
    await signUpForTest(db, OTHER);
  });

  it('starts the league as its owner and sends league_started with the humans', async () => {
    const { groupId, leagueId } = await leagueForTest(db, {
      ownerId: player.userId,
      memberIds: [FRIEND],
      seats: [
        { userId: player.userId, teamId: 'team-gb' },
        { userId: FRIEND, teamId: 'team-kc' },
      ],
    });

    const answer = await startLeague({ groupId });

    expect(answer).toMatchObject({ ok: true, data: { week: 1, deadlineAt: expect.any(String) } });
    expect(await db.select().from(careers).where(eq(careers.leagueId, leagueId))).toHaveLength(1);
    expect(serverEventsForTest('league_started')).toEqual([
      { person: player, event: 'league_started', properties: { group_id: groupId, humans: 2 } },
    ]);
  });

  it.each([
    ['not_enough_humans', false],
    ['not_owner', true],
  ] as const)('refuses with %s and its text, sending nothing', async (code, asMember) => {
    const owner = asMember ? FRIEND : player.userId;
    const { groupId } = await leagueForTest(db, {
      ownerId: owner,
      memberIds: asMember ? [player.userId] : [],
      seats: [{ userId: owner, teamId: 'team-kc' }],
    });

    expect(await startLeague({ groupId })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage(code),
      code,
    });
    expect(serverEventsForTest('league_started')).toEqual([]);
  });

  it('refuses starting twice', async () => {
    const { groupId } = await leagueForTest(db, {
      ownerId: player.userId,
      seats: [
        { userId: player.userId, teamId: 'team-gb' },
        { userId: FRIEND, teamId: 'team-kc' },
      ],
    });
    await startLeague({ groupId });

    expect(await startLeague({ groupId })).toMatchObject({ ok: false, code: 'already_started' });
  });
});
