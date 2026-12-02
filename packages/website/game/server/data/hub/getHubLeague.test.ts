import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getHub } from './getHub';

import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const A = '7a1c2b3a-0000-4000-8000-0000000000d3';
const B = '7a1c2b3a-0000-4000-8000-0000000000d4';

describe("a league member's Central", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("carries the league's week and the member's club, with no solo career needed", async () => {
    await signUpForTest(db, A);
    await signUpForTest(db, B);
    await startedLeagueForTest(db, {
      ownerId: A,
      seats: [
        { userId: A, teamId: 'team-gb' },
        { userId: B, teamId: 'team-kc' },
      ],
    });
    const player = await playerForTest(B);

    const hub = await getHub({ ...player, teamId: player.career!.teamId, career: player.career! });

    expect(hub?.team.id).toBe('team-kc');
    expect(hub?.league).toMatchObject({ week: 1, own: { teamId: 'team-kc' } });
    expect(hub?.press).toBeNull();
    expect(hub?.draft).toBeNull();
    expect(hub?.renewals).toBeNull();
    expect(hub?.tradeProposals).toBeNull();
  });

  it('is null for a solo career', async () => {
    const player = await teamPlayerForTest(db);

    expect((await getHub(player))?.league).toBeNull();
  });
});
