import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getLeaders } from './getLeaders';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe('the stat leaders', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("are ten a category, with the player's own kicker when he is not among them", async () => {
    const player = await teamPlayerForTest(db);

    const leaders = await getLeaders(player);

    expect(leaders?.passingYards).toHaveLength(10);
    expect(leaders?.passingYards[0]?.teamName).toEqual(expect.any(String));
    expect(leaders?.userTeamPlayer?.fieldGoalsMade).toMatchObject({
      teamId: player.teamId,
      position: 'K',
    });
  });
});
