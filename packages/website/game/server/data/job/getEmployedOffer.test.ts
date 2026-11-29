import type { Database } from '@endzone/database/types';
import { employedOfferForTest } from '@endzone/league/testing/employedOfferForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { getEmployedOffer } from './getEmployedOffer';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's employed offer", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it('is nothing without an offer or after it was declined', async () => {
    const player = await teamPlayerForTest(db);
    expect(await getEmployedOffer(player)).toBeNull();

    await employedOfferForTest(db, player.career.id, player.career.seasonId, {
      status: 'declined',
    });

    expect(await getEmployedOffer(player)).toBeNull();
  });

  it('shows a waiting offer with the offering team and the current one', async () => {
    const player = await teamPlayerForTest(db);
    await employedOfferForTest(db, player.career.id, player.career.seasonId);

    const view = await getEmployedOffer(player);

    expect(view).toMatchObject({
      status: 'waiting',
      team: { id: 'team-kc' },
      currentTeam: { id: player.teamId },
    });
  });
});
