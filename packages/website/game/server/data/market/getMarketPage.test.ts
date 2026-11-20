import type { Database } from '@endzone/database/types';
import { releasePlayer } from '@endzone/league/services/market/releasePlayer';
import { beforeEach, describe, expect, it } from 'vitest';

import { getMarketPage } from './getMarketPage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const NO_FILTERS = { position: null, minOverall: 0, maxAge: null, view: 'all' as const };

describe("the player's market page", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("reads the career team's cap and no free agents at the start", async () => {
    const player = await teamPlayerForTest(db);

    const page = await getMarketPage(player, NO_FILTERS);

    expect(page.cap.space).toBe(page.cap.cap - page.cap.payroll);
    expect(page.freeAgents).toEqual([]);
    expect(page.filters).toEqual(NO_FILTERS);
  });

  it('lists a released player and applies the filters it is given', async () => {
    const player = await teamPlayerForTest(db);
    const page = await getMarketPage(player, NO_FILTERS);
    const [contract] = page.cap.topSalaries;
    await releasePlayer(
      db,
      { careerId: player.career.id, teamId: player.teamId, seasonId: player.career.seasonId },
      contract!.playerId
    );

    const all = await getMarketPage(player, NO_FILTERS);
    const other = await getMarketPage(player, {
      position: contract!.position === 'QB' ? 'K' : 'QB',
      minOverall: 0,
      maxAge: null,
      view: 'all',
    });

    expect(all.freeAgents.map((agent) => agent.playerId)).toEqual([contract!.playerId]);
    expect(other.freeAgents).toEqual([]);
  });
});
