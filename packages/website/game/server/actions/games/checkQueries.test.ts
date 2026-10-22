import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { beforeEach, describe, expect, it } from 'vitest';

import { currentWeekGame } from './currentWeekGame';

import { verifyPlayer } from '@game/server/session/verifyPlayer';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

// Every statement is a round trip behind the pooler, and a snap makes these checks first.
describe("a live change's checks", () => {
  let counter: QueryCounter;

  beforeEach(() => {
    counter = new QueryCounter();
  });

  it('read the player and their career in one statement', async () => {
    const db = await openServerTestDatabase({ logger: counter });
    await teamPlayerForTest(db);
    counter.reset();

    expect((await verifyPlayer())?.career).not.toBeNull();
    expect(counter.count()).toBe(1);
  });

  it("find the season's current week without reading its games", async () => {
    const db = await openServerTestDatabase({ logger: counter });
    const player = await teamPlayerForTest(db);
    const { gameId } = await teamGameForTest(db, player);
    counter.reset();

    await currentWeekGame(player, gameId);

    expect(counter.count(/select "week", "status" from "games"/)).toBe(0);
    expect(counter.count()).toBeLessThanOrEqual(2);
  });
});
