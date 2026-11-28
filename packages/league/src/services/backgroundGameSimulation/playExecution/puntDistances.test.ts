import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { executeNFLPunt } from './nflSpecialTeamsLogic';
import type { BackgroundGameWorker } from '../types';

const puntFrom = (yardLine: number, seed: number) =>
  executeNFLPunt({
    rng: createRandomGenerator(seed),
    yardLine,
    possession: 'home',
    homeTeamAbbreviation: 'GB',
    awayTeamAbbreviation: 'NO',
  } as unknown as BackgroundGameWorker);

// The replay could not draw a punt's arc and its return: only the net yards reached the play.
describe("a punt's distances", () => {
  it('keep the kick and the return, which net to the yards it gave up', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const punt = puntFrom(30, seed);

      expect(punt.kickYards).toBeGreaterThan(0);
      expect(punt.returnYards).toBeGreaterThanOrEqual(0);
      if (punt.result === 'punt' && !punt.description.includes('Touchback')) {
        expect(punt.kickYards! - punt.returnYards!).toBe(-punt.yards);
      }
    }
  });

  it('keep no return on a touchback', () => {
    const touchbacks = Array.from({ length: 60 }, (_, seed) => puntFrom(60, seed + 1)).filter(
      (punt) => punt.description.includes('Touchback')
    );

    expect(touchbacks.length).toBeGreaterThan(0);
    for (const punt of touchbacks) expect(punt.returnYards).toBe(0);
  });

  it('roll a deep punt into the end zone as a touchback at the 20', () => {
    const touchbacks = Array.from({ length: 200 }, (_, seed) => puntFrom(30, seed + 1)).filter(
      (punt) => punt.description.includes('Touchback')
    );

    expect(touchbacks.length).toBeGreaterThan(0);
    for (const punt of touchbacks) {
      expect(punt).toMatchObject({
        result: 'punt',
        points: 0,
        kickYards: 70,
        returnYards: 0,
        nextYardLine: 20,
        yards: -50,
        description: 'GB punts 70 yards into the end zone. Touchback — NO start at their 20.',
      });
    }
  });
});
