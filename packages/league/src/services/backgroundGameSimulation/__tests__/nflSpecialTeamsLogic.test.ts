import { resolvePunt } from '@endzone/engine/punt/punt';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { executeNFLFieldGoal, executeNFLPunt } from '../playExecution/nflSpecialTeamsLogic';
import type { BackgroundGameWorker } from '../types';

const kickFrom = (yardLine: number) =>
  executeNFLFieldGoal({
    possession: 'home',
    yardLine,
    homeTeamAbbreviation: 'IND',
  } as BackgroundGameWorker & { homeTeamAbbreviation: string });

// The fallback for a worker without shared rosters made half its kicks from 50 yards out to any
// distance.
describe('a field goal on the legacy path', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [30, 87],
    [45, 72],
  ])('misses from the %s, a %s-yard try, however lucky the kick', (yardLine) => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(kickFrom(yardLine)).toMatchObject({ result: 'missed', points: 0 });
  });

  it('makes a 47-yard kick on the same luck', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(kickFrom(70)).toMatchObject({ result: 'field_goal', points: 3 });
  });
});

const puntWorker = (seed: number, yardLine: number) =>
  ({
    possession: 'home',
    yardLine,
    rng: createRandomGenerator(seed),
    homeTeamAbbreviation: 'IND',
    awayTeamAbbreviation: 'KC',
  }) as unknown as BackgroundGameWorker & { homeTeamAbbreviation: string };

function seedFor(yardLine: number, wanted: (r: ReturnType<typeof resolvePunt>) => boolean) {
  for (let seed = 1; seed < 5000; seed += 1) {
    if (wanted(resolvePunt(createRandomGenerator(seed), yardLine))) return seed;
  }
  throw new Error('no seed reaches the punt');
}

describe('a punt carries the engine flags the field draws from', () => {
  it.each([
    [
      'returned',
      30,
      (r: ReturnType<typeof resolvePunt>) =>
        !r.isTouchback && !r.isFairCatch && !r.isReturnTouchdown && r.returnYards > 0,
    ],
    ['fair catch', 60, (r: ReturnType<typeof resolvePunt>) => r.isFairCatch],
    [
      'placed touchback',
      60,
      (r: ReturnType<typeof resolvePunt>) => r.isTouchback && r.puntDistance >= 100 - 60,
    ],
    [
      'rolled',
      50,
      (r: ReturnType<typeof resolvePunt>) => r.isTouchback && r.puntDistance === 100 - 50,
    ],
    ['return touchdown', 30, (r: ReturnType<typeof resolvePunt>) => r.isReturnTouchdown],
  ])('a %s punt', (_name, yardLine, wanted) => {
    const seed = seedFor(yardLine, wanted);
    const expected = resolvePunt(createRandomGenerator(seed), yardLine);

    const result = executeNFLPunt(puntWorker(seed, yardLine));

    expect(result.punt).toEqual({
      isTouchback: expected.isTouchback,
      isFairCatch: expected.isFairCatch,
      isReturnTouchdown: expected.isReturnTouchdown,
    });
    expect(wanted(expected)).toBe(true);
  });
});
