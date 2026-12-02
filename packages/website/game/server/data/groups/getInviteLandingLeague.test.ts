import { QueryCounter } from '@endzone/database/testing/queryCounter';
import type { Database } from '@endzone/database/types';
import { leagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getInviteLanding } from './getInviteLanding';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const OWNER = '7a1c2b3a-0000-4000-8000-0000000000e4';
const counter = new QueryCounter();

describe('the invite landing for a league', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;

  beforeEach(async () => {
    counter.reset();
    db = await openServerTestDatabase({ logger: counter });
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER);
  });

  it("carries the league flag in a signed-in player's view", async () => {
    const league = await leagueForTest(db, { ownerId: OWNER, name: 'A liga', code: 'K7M4QX9P' });

    expect(await getInviteLanding(player, league.code)).toMatchObject({
      kind: 'ready',
      preview: { name: 'A liga', league: true },
    });
  });

  it('reads no group for a visitor', async () => {
    await leagueForTest(db, { ownerId: OWNER, name: 'A liga', code: 'K7M4QX9P' });
    counter.reset();

    const view = await getInviteLanding(null, 'K7M4QX9P');

    expect(view.kind).toBe('visitor');
    expect(counter.count()).toBe(0);
    expect(JSON.stringify(view)).not.toContain('A liga');
  });
});
