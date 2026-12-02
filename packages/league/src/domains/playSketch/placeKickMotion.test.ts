import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { placeKickMotion } from './placeKickMotion';
import { placeKickUnits } from './placeKickUnits';
import { SNAP_T } from './sketchConstants';
import { positionAt } from './sketchKeys';
import type { KickInput } from './types';

type Place = Extract<KickInput, { kind: 'field_goal' | 'extra_point' }>;

function run(over: Partial<Place>, seed = 1) {
  const input: Place = { kind: 'field_goal', los: 80, result: 'good', ...over };
  const { kicking, receiving } = placeKickUnits(
    input.los,
    kickTestRoster('tb'),
    kickTestRoster('atl'),
    undefined
  );
  const motion = placeKickMotion({
    input,
    kicking,
    receiving,
    random: createRandomGenerator(seed),
  });
  return { motion, receiving };
}
const at = (m: ReturnType<typeof run>['motion'], t: number) => positionAt(m.ball, t);

describe('placeKickMotion', () => {
  it('ends a good kick on the end line within 3 yards of the middle', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { motion } = run({}, seed);
      const end = at(motion, motion.air[1]);
      expect(end.x).toBe(110);
      expect(Math.abs(end.y - 26.65)).toBeLessThanOrEqual(3);
    }
  });

  it('ends a miss outside the upright on the named side', () => {
    const left = at(run({ result: 'miss', missSide: 'left' }).motion, 0.8);
    const right = at(run({ result: 'miss', missSide: 'right' }).motion, 0.8);
    expect(left.x).toBe(110);
    expect(left.y).toBeLessThan(26.65 - 3);
    expect(left.y).toBeCloseTo(0.36 * 53.3, 0);
    expect(right.y).toBeGreaterThan(26.65 + 3);
    expect(right.y).toBeCloseTo(0.64 * 53.3, 0);
  });

  it('ends a block at the line of scrimmage with a rusher at the ball', () => {
    const { motion, receiving } = run({ result: 'blocked' });
    const down = at(motion, motion.air[1]);
    expect(down.x).toBe(80);
    const rusher = motion.named.find((n) => n.role === 'rusher')!;
    expect(receiving.map((p) => p.player.id)).toContain(rusher.id);
    const keys = motion.keys.get(rusher.id)!;
    const where = positionAt(keys, motion.air[1]);
    expect(Math.hypot(where.x - down.x, where.y - down.y)).toBeLessThan(1.5);
    expect(motion.air[1]).toBeLessThan(0.8);
  });

  it('orders the snap, the foot, the flight and the end', () => {
    for (const result of ['good', 'miss', 'blocked'] as const) {
      const { motion } = run({ result, missSide: 'left' });
      expect(SNAP_T).toBeLessThan(motion.air[0]);
      expect(motion.air[0]).toBeLessThan(motion.air[1]);
      expect(motion.air[1]).toBeLessThan(motion.endT);
    }
  });

  it('names the kicker from the start and sets him as the hot player', () => {
    const { motion } = run({});
    expect(motion.named[0]).toMatchObject({ id: 'tb-k', role: 'kicker', from: 0 });
    expect(motion.hotId).toBe('tb-k');
  });
});
