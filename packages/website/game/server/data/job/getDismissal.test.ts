import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getDismissal } from './getDismissal';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's dismissal", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it('is nothing for a coach who was not dismissed', async () => {
    expect(await getDismissal(await teamPlayerForTest(db))).toBeNull();
  });

  it('shows the old team and the offers of a dismissed coach', async () => {
    const player = await teamPlayerForTest(db);
    await dismissCareerForTest(db, player);

    const view = await getDismissal(player);

    expect(view?.team.id).toBe(player.teamId);
    expect(view?.offers.length).toBeGreaterThanOrEqual(3);
  });
});
