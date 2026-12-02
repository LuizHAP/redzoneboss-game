import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { chase, converge, hold } from './kickMotionKit';

const inField = (keys: number[][]) =>
  keys.every(([, x, y]) => x! >= -10 && x! <= 110 && y! >= 0 && y! <= 53.3);
const sorted = (keys: number[][]) => keys.every((k, i) => i === 0 || k[0]! >= keys[i - 1]![0]!);

describe('converge', () => {
  it('ends on the target at the given moment', () => {
    const keys = converge({ x: 50, y: 5 }, { x: 70, y: 30 }, 0.6, createRandomGenerator(1));
    expect(keys.at(-1)).toEqual([0.6, 70, 30]);
  });

  it('keeps keys sorted by time after the snap and inside the field', () => {
    const keys = converge({ x: 50, y: 5 }, { x: 70, y: 30 }, 0.6, createRandomGenerator(2));
    expect(sorted(keys)).toBe(true);
    expect(keys[0]![0]).toBeGreaterThan(0.12);
    expect(inField(keys)).toBe(true);
  });

  it('gives the same keys for the same random and other keys for another', () => {
    const run = (seed: number) =>
      converge({ x: 50, y: 5 }, { x: 70, y: 30 }, 0.6, createRandomGenerator(seed));
    expect(run(3)).toEqual(run(3));
    expect(run(3)).not.toEqual(run(4));
  });
});

describe('chase', () => {
  it('trails the runner and ends on his last spot', () => {
    const runner: [number, number, number][] = [
      [0.12, 80, 20],
      [0.5, 60, 20],
      [0.95, 20, 30],
    ];
    const keys = chase({ x: 50, y: 40 }, runner, 0.4, 0.95, 3, createRandomGenerator(5));
    expect(sorted(keys)).toBe(true);
    expect(inField(keys)).toBe(true);
    expect(keys.at(-1)![0]).toBe(0.95);
    expect(keys.at(-1)![1]).toBeCloseTo(23, 0);
  });
});

describe('hold', () => {
  it('stands the player still through the snap', () => {
    expect(hold({ x: 40, y: 20 })).toEqual([
      [0, 40, 20],
      [0.12, 40, 20],
    ]);
  });
});
