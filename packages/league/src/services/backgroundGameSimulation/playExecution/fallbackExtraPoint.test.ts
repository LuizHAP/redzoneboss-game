import { extraPointBlockRngOf } from '@endzone/engine/playGenerator/specialTeams/extraPointBlock';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import { describe, expect, it, vi } from 'vitest';

import { fallbackExtraPoint } from './fallbackExtraPoint';

const ATTEMPTS = 20000;
const { NFL_SCORING, EXTRA_POINT } = DEFAULT_CALIBRATION;

const draws = (rng: RandomGenerator) => vi.spyOn(rng, 'next');

describe('fallbackExtraPoint', () => {
  it('draws one number from the game for a kick, and one from the block stream only for a miss', () => {
    const rng = new RandomGenerator(3);
    const blockRng = new RandomGenerator(4);
    const gameDraws = draws(rng);
    const blockDraws = draws(blockRng);

    gameDraws.mockReturnValueOnce(0.5);
    fallbackExtraPoint(rng, blockRng, NFL_SCORING, EXTRA_POINT);
    expect(blockDraws).not.toHaveBeenCalled();

    gameDraws.mockReturnValueOnce(0.99);
    fallbackExtraPoint(rng, blockRng, NFL_SCORING, EXTRA_POINT);
    expect(gameDraws).toHaveBeenCalledTimes(2);
    expect(blockDraws).toHaveBeenCalledTimes(1);
  });

  it('blocks about as many kicks as the NFL and makes the league rate', () => {
    const rng = new RandomGenerator(11);
    const blockRng = extraPointBlockRngOf(11);
    const kicks = Array.from({ length: ATTEMPTS }, () =>
      fallbackExtraPoint(rng, blockRng, NFL_SCORING, EXTRA_POINT)
    );

    const blocked = kicks.filter((kick) => kick.blocked === true).length / ATTEMPTS;
    const made = kicks.filter((kick) => kick.good).length / ATTEMPTS;
    expect(blocked).toBeGreaterThanOrEqual(0.006);
    expect(blocked).toBeLessThanOrEqual(0.012);
    expect(Math.abs(made - NFL_SCORING.EXTRA_POINT_SUCCESS_RATE)).toBeLessThan(0.01);
  });

  it('blocks nothing at a rate of 0 and draws the game exactly as it always did', () => {
    const rng = new RandomGenerator(5);
    const before = new RandomGenerator(5);
    const blockRng = extraPointBlockRngOf(5);

    for (let kick = 0; kick < 200; kick++) {
      const result = fallbackExtraPoint(rng, blockRng, NFL_SCORING, { BLOCK_RATE: 0 });
      expect(result.blocked).toBeUndefined();
      expect(result.good).toBe(before.next() < NFL_SCORING.EXTRA_POINT_SUCCESS_RATE);
    }
    expect(rng.next()).toBe(before.next());
  });

  it('sends a miss outside an upright when it is not blocked', () => {
    const rng = new RandomGenerator(1);
    vi.spyOn(rng, 'next').mockReturnValue(0.99);

    expect(fallbackExtraPoint(rng, new RandomGenerator(2), NFL_SCORING, { BLOCK_RATE: 0 })).toEqual(
      { good: false, missSide: 'right' }
    );
  });
});
