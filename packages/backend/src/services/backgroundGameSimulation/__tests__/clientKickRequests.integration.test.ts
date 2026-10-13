import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { chooseBackgroundPlay, toPlayCall } from '../chooseBackgroundPlay';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';

import { games, seasons } from '@/db/schema/schema';
import { RandomGenerator } from '@/simulation/randomGenerator';
import { initTestDatabase } from '@/tests/testDatabase';

const FIRST_AND_TEN: Partial<BackgroundGameWorker> = {
  quarter: 2,
  timeRemaining: 780,
  down: 1,
  distance: 10,
  yardLine: 30,
  homeScore: 0,
  awayScore: 0,
};

// An 82-yard field goal
const FOURTH_AND_TEN_DEEP: Partial<BackgroundGameWorker> = {
  ...FIRST_AND_TEN,
  down: 4,
  yardLine: 35,
};

let gameId: string;
let live: LiveGameService;

beforeAll(async () => {
  const db = await initTestDatabase();
  const season = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, season.id), eq(games.week, 1)))
      .limit(1)
  )[0]!.id;
  await backgroundGameSimulation.executeLivePlay(gameId, 'run');
  const facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
  live = (facade as unknown as { liveGameService: LiveGameService }).liveGameService;
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

// Puts the live game in a situation with a seeded generator, and returns the play the server's
// play caller picks there for that seed.
function onPlay(situation: Partial<BackgroundGameWorker>) {
  const worker = live.getState(gameId)!.worker;
  Object.assign(worker, situation, { rng: new RandomGenerator(42) });
  const expected = chooseBackgroundPlay({ ...worker, rng: new RandomGenerator(42) });
  const resolvePlay = vi.spyOn(worker.sharedPlayGen!, 'resolvePlay');
  return { expected, resolvePlay };
}

// A Field Goal or Punt the user picked on 4th down went out again with the next snap, and the
// server ran it as the opponent's 1st and 10: an 87-yard field goal that was good.
describe('a kick a live game asks for on the wrong play', () => {
  it.each(['field_goal', 'punt'] as const)(
    'runs the play caller’s play instead of a %s on 1st and 10',
    async (kick) => {
      const { expected, resolvePlay } = onPlay(FIRST_AND_TEN);

      const { play } = await backgroundGameSimulation.executeLivePlay(gameId, kick, kick);

      expect(play.playType).not.toBe(kick);
      expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
      resolvePlay.mockRestore();
    }
  );

  it('lets the play caller decide a 4th down where the field goal asked for is too long', async () => {
    const { expected, resolvePlay } = onPlay(FOURTH_AND_TEN_DEEP);

    const { play } = await backgroundGameSimulation.executeLivePlay(
      gameId,
      'field_goal',
      'field_goal'
    );

    expect(play.playType).not.toBe('field_goal');
    expect(play.playType).toBe(toPlayCall(expected));
    resolvePlay.mockRestore();
  });
});
