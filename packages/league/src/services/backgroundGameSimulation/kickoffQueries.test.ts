import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

const GAME = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';

// The kickoff decides the week's 15 other games; behind the pooler each statement is a round trip.
describe("the opening kickoff's statements", () => {
  it("read the week's rosters once for all its games", async () => {
    const counter = new QueryCounter();
    const db = await createTestDatabase({ logger: counter });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const facade = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );

    await facade.executeLiveOpeningKickoff(GAME, 'home');

    expect(counter.count(/from\s+\(select/i)).toBeLessThanOrEqual(2);
    expect(counter.count()).toBeLessThan(40);
  }, 120_000);
});
