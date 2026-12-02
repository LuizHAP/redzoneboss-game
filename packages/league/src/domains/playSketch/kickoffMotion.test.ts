import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { kickoffMotion } from './kickoffMotion';
import { kickoffUnits } from './kickoffUnits';
import { kickTestRoster } from './kickTestRoster';
import { SNAP_T } from './sketchConstants';
import { positionAt } from './sketchKeys';
import type { KickInput } from './types';

type Kickoff = Extract<KickInput, { kind: 'kickoff' }>;
const BASE: Kickoff = {
  kind: 'kickoff',
  kickDistance: 62,
  isTouchback: false,
  isReturnTouchdown: false,
  startingYardLine: 27,
};

function run(over: Partial<Kickoff>, seed = 1) {
  const input = { ...BASE, ...over };
  const { kicking, receiving } = kickoffUnits(kickTestRoster('tb'), kickTestRoster('atl'));
  const motion = kickoffMotion({ input, kicking, receiving, random: createRandomGenerator(seed) });
  return { motion, receiving };
}
const landing = (m: ReturnType<typeof run>['motion']) => positionAt(m.ball, m.air[1]);
const end = (m: ReturnType<typeof run>['motion']) => positionAt(m.ball, m.endT);

describe('kickoffMotion', () => {
  it('lands the ball at the 35 plus the kick and runs it back to the receiving line', () => {
    const { motion } = run({});
    expect(landing(motion).x).toBeCloseTo(97, 1);
    expect(end(motion).x).toBeCloseTo(73, 1);
  });

  it('clamps a kick past the end line to 110', () => {
    expect(
      landing(run({ kickDistance: 80, isTouchback: true, startingYardLine: 35 }).motion).x
    ).toBe(110);
  });

  it('runs a touchdown to the goal line', () => {
    const { motion } = run({ isReturnTouchdown: true, startingYardLine: 0 });
    expect(end(motion).x).toBe(0);
  });

  it('rolls a touchback into the end zone, also from a kick that landed at 95 to 100', () => {
    for (const kickDistance of [60, 63, 70]) {
      const { motion, receiving } = run({ kickDistance, isTouchback: true, startingYardLine: 35 });
      expect(end(motion).x).toBeGreaterThanOrEqual(100);
      const returner = motion.keys.get(receiving.find((p) => p.role === 'kr')!.player.id)!;
      expect(new Set(returner.map((k) => k[1])).size).toBe(1);
      expect(motion.hotId).toBeNull();
    }
  });

  it('has the depth chart returner field the kick', () => {
    const { motion } = run({});
    expect(motion.hotId).toBe('atl-kr');
    expect(motion.named.find((n) => n.role === 'returner')?.id).toBe('atl-kr');
    expect(motion.named.find((n) => n.role === 'kicker')).toMatchObject({ id: 'tb-k', from: 0 });
  });

  it('orders the foot, the landing and the end after the snap', () => {
    for (const over of [{}, { isTouchback: true }]) {
      const { motion } = run(over);
      expect(SNAP_T).toBeLessThanOrEqual(motion.air[0]);
      expect(motion.air[0]).toBeLessThan(motion.air[1]);
      expect(motion.air[1]).toBeLessThan(motion.endT);
    }
  });
});
