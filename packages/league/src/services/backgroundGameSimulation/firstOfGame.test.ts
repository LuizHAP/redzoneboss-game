import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

const LONG = 120_000;
// A week-1 game of the migration's season.
const GAME = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

function facadeOn(database: Database) {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(database)),
    database
  );
}

describe("the first play of a live game, decided from the game's saved situation", () => {
  it(
    'marks only the first play after the kickoff, even after a reload',
    async () => {
      const { nextSnap } = await facadeOn(db).executeLiveOpeningKickoff(GAME, 'home', 0);

      const first = await facadeOn(db).executeLivePlay(GAME, 'auto', undefined, nextSnap);
      const second = await facadeOn(db).executeLivePlay(GAME, 'auto', undefined, first.nextSnap);
      const third = await facadeOn(db).executeLivePlay(GAME, 'auto', undefined, second.nextSnap);
      const afterReload = await facadeOn(db).executeLivePlay(
        GAME,
        'auto',
        undefined,
        third.nextSnap
      );

      expect([first, second, third, afterReload].map((play) => play.firstOfGame)).toEqual([
        true,
        false,
        false,
        false,
      ]);
    },
    LONG
  );

  it(
    'answers the first snap asked again as replayed, still the first play',
    async () => {
      const facade = facadeOn(db);
      const { nextSnap } = await facade.executeLiveOpeningKickoff(GAME, 'home', 0);
      await facade.executeLivePlay(GAME, 'auto', undefined, nextSnap);

      const again = await facadeOn(db).executeLivePlay(GAME, 'auto', undefined, nextSnap);

      expect({ replayed: again.replayed, firstOfGame: again.firstOfGame }).toEqual({
        replayed: true,
        firstOfGame: true,
      });
    },
    LONG
  );

  it(
    'marks the first play of a game whose first snap runs the kickoff itself',
    async () => {
      const facade = facadeOn(db);

      const first = await facade.executeLivePlay(GAME, 'auto');
      const second = await facade.executeLivePlay(GAME, 'auto');

      expect([first.firstOfGame, second.firstOfGame]).toEqual([true, false]);
    },
    LONG
  );
});
