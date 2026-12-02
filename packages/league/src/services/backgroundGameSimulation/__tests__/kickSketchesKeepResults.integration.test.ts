import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { PlayExecutionService } from '../playExecutionService';

const kickSketches = vi.hoisted(() => ({ off: false }));

vi.mock('../liveKickSketch', async (original) => {
  const real = await original<typeof import('../liveKickSketch')>();
  return {
    ...real,
    liveKickSnapSketch: (...args: Parameters<typeof real.liveKickSnapSketch>) =>
      kickSketches.off ? null : real.liveKickSnapSketch(...args),
  };
});
vi.mock('../liveKickFollowUpSketch', async (original) => {
  const real = await original<typeof import('../liveKickFollowUpSketch')>();
  return {
    ...real,
    liveKickFollowUpSketch: (...args: Parameters<typeof real.liveKickFollowUpSketch>) =>
      kickSketches.off ? null : real.liveKickFollowUpSketch(...args),
  };
});

const GAME = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';
const LONG = 240_000;

async function playOut(db: Database) {
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  const log: unknown[] = [];
  let sketches = 0;
  const opening = await facade.executeLiveOpeningKickoff(GAME, 'home');
  if (opening.kickoff.sketch) sketches += 1;
  log.push({ ...opening.kickoff, sketch: null }, opening.gameState);
  for (let snap = 0; snap < 400; snap++) {
    const { play, followUps, gameState } = await facade.executeLivePlay(GAME, 'auto');
    if (play.sketch) sketches += 1;
    sketches += followUps.filter((f) => f.sketch).length;
    log.push(
      { ...play, sketch: null },
      followUps.map((f) => ({ ...f, sketch: null })),
      gameState
    );
    if (gameState.isCompleted) break;
  }
  return { log, sketches };
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('the kick sketches', () => {
  it(
    'never change a result, a statistic, a credited player, the clock or the score',
    async () => {
      kickSketches.off = false;
      const drawn = await playOut(await createTestDatabase());
      kickSketches.off = true;
      const plain = await playOut(await createTestDatabase());
      kickSketches.off = false;

      expect(plain.sketches).toBeLessThan(drawn.sketches);
      expect(drawn.log).toEqual(plain.log);
    },
    LONG
  );
});
