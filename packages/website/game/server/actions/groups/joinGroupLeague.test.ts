import type { Database } from '@endzone/database/types';
import { leagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { joinGroup } from './joinGroup';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const OWNER_A = '7a1c2b3a-0000-4000-8000-0000000000f4';
const OWNER_B = '7a1c2b3a-0000-4000-8000-0000000000f5';

describe('joining a league group', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER_A);
    await signUpForTest(db, OWNER_B);
  });

  it('sends group_joined with league: true', async () => {
    const league = await leagueForTest(db, { ownerId: OWNER_A });

    await joinGroup({ code: league.code, via: 'link' });

    expect(serverEventsForTest('group_joined')).toEqual([
      {
        person: player,
        event: 'group_joined',
        properties: { group_id: league.groupId, via: 'link', member_count: 2, league: true },
      },
    ]);
  });

  it('refuses a second league with the already_in_league message', async () => {
    const first = await leagueForTest(db, { ownerId: OWNER_A });
    const second = await leagueForTest(db, { ownerId: OWNER_B });
    await joinGroup({ code: first.code, via: 'code' });

    expect(await joinGroup({ code: second.code, via: 'code' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('already_in_league'),
      code: 'already_in_league',
    });
  });
});
