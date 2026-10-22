import { plays } from '@endzone/database/schema/games';
import { liveGames } from '@endzone/database/schema/liveGames';
import { players } from '@endzone/database/schema/players';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, gt } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

const LONG = 120_000;
const GAME = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';

let db: Database;
let counter: QueryCounter;
let facade: BackgroundGameSimulationFacade;

beforeEach(async () => {
  counter = new QueryCounter();
  db = await createTestDatabase({ logger: counter });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  await facade.executeLiveOpeningKickoff(GAME, 'home');
  for (let snap = 0; snap < 5; snap++) await facade.executeLivePlay(GAME, 'auto');
  counter.reset();
});

// Behind the pooler every statement is a round trip, so a snap's statements are its time.
describe("a live snap's statements", () => {
  it(
    "move the week's other games in one update, not one per game",
    async () => {
      await facade.executeLivePlay(GAME, 'auto');

      expect(counter.count(/update\s+"?games"?\s+set/i)).toBeLessThanOrEqual(2);
    },
    LONG
  );

  it(
    'read no roster: both teams come with the live game, as the kickoff found them',
    async () => {
      await facade.executeLivePlay(GAME, 'auto');

      expect(counter.count(/from\s+"?(players|career_players)"?/i)).toBe(0);
    },
    LONG
  );
});

describe("a live game's rosters", () => {
  it(
    "stay the kickoff's for the whole game, whatever changes on the roster screen meanwhile",
    async () => {
      const [last] = await db
        .select({ sequence: plays.sequence })
        .from(plays)
        .where(eq(plays.gameId, GAME))
        .orderBy(desc(plays.sequence))
        .limit(1);
      await db.update(players).set({ lastName: 'Renamed' });

      for (let snap = 0; snap < 10; snap++) await facade.executeLivePlay(GAME, 'auto');

      const later = await db
        .select({ description: plays.description })
        .from(plays)
        .where(and(eq(plays.gameId, GAME), gt(plays.sequence, last!.sequence!)));
      expect(later.length).toBeGreaterThan(0);
      expect(later.some((play) => play.description.includes('Renamed'))).toBe(false);
    },
    LONG
  );

  it(
    'are loaded as before for a game kicked off before they were kept',
    async () => {
      await db.update(liveGames).set({ rosters: null }).where(eq(liveGames.gameId, GAME));
      const before = (await db.select().from(plays).where(eq(plays.gameId, GAME))).length;

      await facade.executeLivePlay(GAME, 'auto');

      expect((await db.select().from(plays).where(eq(plays.gameId, GAME))).length).toBeGreaterThan(
        before
      );
    },
    LONG
  );
});

describe('Sim to End', () => {
  it(
    'plays the rest of the game in one transaction with its writes in batches',
    async () => {
      await facade.finishLiveGame(GAME);

      // One batch of the game's own plays, and the week's other games revealed in batches of 500.
      expect(counter.count(/insert into "plays"/)).toBeLessThanOrEqual(8);
      expect(counter.count()).toBeLessThan(300);
    },
    LONG
  );
});
