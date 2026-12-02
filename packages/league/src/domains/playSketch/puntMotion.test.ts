import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { puntMotion } from './puntMotion';
import { puntUnits } from './puntUnits';
import { SNAP_T } from './sketchConstants';
import { positionAt } from './sketchKeys';
import type { KickInput } from './types';

type Punt = Extract<KickInput, { kind: 'punt' }>;

const BASE: Punt = {
  kind: 'punt',
  los: 40,
  kickYards: 45,
  returnYards: 8,
  isTouchback: false,
  isFairCatch: false,
  isReturnTouchdown: false,
  receivingYardLine: 23,
};

function run(over: Partial<Punt>, seed = 1) {
  const input = { ...BASE, ...over };
  const { kicking, receiving } = puntUnits(input.los, kickTestRoster('tb'), kickTestRoster('atl'));
  const motion = puntMotion({ input, kicking, receiving, random: createRandomGenerator(seed) });
  return { motion, receiving, input };
}
const landing = (m: ReturnType<typeof run>['motion']) => positionAt(m.ball, m.air[1]);
const end = (m: ReturnType<typeof run>['motion']) => positionAt(m.ball, m.endT);

describe('puntMotion', () => {
  it('lands a returned punt at the line plus its distance and runs it to the receiving line', () => {
    const { motion } = run({});
    expect(landing(motion).x).toBeCloseTo(85, 1);
    expect(end(motion).x).toBeCloseTo(77, 1);
  });

  it('brings a zero-yard return down where it was caught', () => {
    const { motion } = run({ returnYards: 0, receivingYardLine: 15 });
    expect(end(motion).x).toBeCloseTo(85, 1);
  });

  it('has the returner catch a fair catch at the spot and stand', () => {
    const { motion, receiving } = run({ isFairCatch: true, returnYards: 0, receivingYardLine: 15 });
    const returner = motion.keys.get(receiving.find((p) => p.role === 'pr')!.player.id)!;
    expect(end(motion).x).toBeCloseTo(85, 1);
    expect(returner.at(-1)![1]).toBeCloseTo(85, 1);
    expect(positionAt(returner, motion.air[1]).x).toBeCloseTo(returner.at(-1)![1], 1);
    expect(motion.endT).toBeLessThan(0.95);
  });

  it('clamps a placed touchback to the end line with no one running it back', () => {
    const { motion, receiving } = run({
      los: 60,
      kickYards: 55,
      returnYards: 0,
      isTouchback: true,
      receivingYardLine: 20,
    });
    expect(landing(motion).x).toBe(110);
    expect(end(motion).x).toBeGreaterThanOrEqual(100);
    const returner = motion.keys.get(receiving.find((p) => p.role === 'pr')!.player.id)!;
    expect(new Set(returner.map((k) => k[1])).size).toBe(1);
    expect(motion.hotId).toBeNull();
  });

  it('lands a rolled punt short of the goal line and rests in the end zone', () => {
    const { motion } = run({
      los: 60,
      kickYards: 40,
      returnYards: 0,
      isTouchback: true,
      receivingYardLine: 20,
    });
    expect(landing(motion).x).toBeLessThanOrEqual(100);
    expect(end(motion).x).toBeGreaterThanOrEqual(100);
  });

  it('runs a return touchdown to the goal line', () => {
    const { motion } = run({ isReturnTouchdown: true, returnYards: 85, receivingYardLine: 0 });
    expect(end(motion).x).toBe(0);
  });

  it('orders the foot, the landing and the end after the snap', () => {
    for (const over of [{}, { isFairCatch: true }, { isTouchback: true }]) {
      const { motion } = run(over);
      expect(SNAP_T).toBeLessThan(motion.air[0]);
      expect(motion.air[0]).toBeLessThan(motion.air[1]);
      expect(motion.air[1]).toBeLessThan(motion.endT);
    }
  });

  it('names the punter from the start and the returner from the catch', () => {
    const { motion } = run({});
    expect(motion.named[0]).toMatchObject({ id: 'tb-p', role: 'punter', from: 0 });
    expect(motion.named[1]).toMatchObject({ id: 'atl-pr', role: 'returner' });
    expect(motion.named[1]!.from).toBeGreaterThanOrEqual(motion.air[1] - 0.02);
  });
});
