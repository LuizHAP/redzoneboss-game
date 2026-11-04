import { games, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import {
  chooseBackgroundPlay,
  toPlayCall,
} from '@endzone/league/services/backgroundGameSimulation/chooseBackgroundPlay';
import type { Situation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import {
  editLiveSituation,
  liveWorkerOf,
  recordLiveResolvePlay,
  useLiveRandom,
} from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

const FIRST_AND_TEN: Partial<Situation> = {
  quarter: 2,
  timeRemaining: 780,
  down: 1,
  distance: 10,
  yardLine: 30,
  homeScore: 0,
  awayScore: 0,
};

// An 82-yard field goal
const FOURTH_AND_TEN_DEEP: Partial<Situation> = {
  ...FIRST_AND_TEN,
  down: 4,
  yardLine: 35,
};

let gameId: string;
let facade: BackgroundGameSimulationFacade;
const restores: Array<() => void> = [];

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
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterEach(() => {
  restores.splice(0).forEach((restore) => restore());
});

// Puts the live game in a situation with a seeded generator, and returns the play the server's
// play caller picks there for that seed.
async function onPlay(situation: Partial<Situation>) {
  await editLiveSituation(gameId, situation);
  const worker = await liveWorkerOf(facade, gameId);
  const expected = chooseBackgroundPlay({ ...worker, rng: new RandomGenerator(42) });
  restores.push(useLiveRandom(facade, () => new RandomGenerator(42)));
  const { resolvePlay, restore } = recordLiveResolvePlay(facade);
  restores.push(restore);
  return { expected, resolvePlay };
}

// A Field Goal or Punt the user picked on 4th down went out again with the next snap, and the
// server ran it as the opponent's 1st and 10: an 87-yard field goal that was good.
describe('a kick a live game asks for on the wrong play', () => {
  it.each(['field_goal', 'punt'] as const)(
    'runs the play caller’s play instead of a %s on 1st and 10',
    async (kick) => {
      const { expected, resolvePlay } = await onPlay(FIRST_AND_TEN);

      const { play } = await backgroundGameSimulation.executeLivePlay(gameId, kick, kick);

      expect(play.playType).not.toBe(kick);
      expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
    }
  );

  it('lets the play caller decide a 4th down where the field goal asked for is too long', async () => {
    const { expected } = await onPlay(FOURTH_AND_TEN_DEEP);

    const { play } = await backgroundGameSimulation.executeLivePlay(
      gameId,
      'field_goal',
      'field_goal'
    );

    expect(play.playType).not.toBe('field_goal');
    expect(play.playType).toBe(toPlayCall(expected));
  });
});
