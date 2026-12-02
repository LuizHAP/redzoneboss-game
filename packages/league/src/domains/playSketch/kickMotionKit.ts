import type { SketchKey } from '@endzone/shared/types/playSketch';

import { SNAP_T } from './sketchConstants';
import { fromLineup, jitter, key, positionAt } from './sketchKeys';
import type { SketchRandom } from './types';

interface Spot {
  x: number;
  y: number;
}

export function hold(at: Spot): SketchKey[] {
  return fromLineup(at.x, at.y, []);
}

export function converge(
  from: Spot,
  target: Spot,
  endT: number,
  random: SketchRandom,
  spread = 1.5
): SketchKey[] {
  const midT = SNAP_T + (endT - SNAP_T) * 0.55;
  return [
    key(
      midT,
      from.x + (target.x - from.x) * 0.55,
      from.y + (target.y - from.y) * 0.55 + jitter(random, spread)
    ),
    key(endT, target.x, target.y),
  ];
}

export function chase(
  from: Spot,
  runner: SketchKey[],
  startT: number,
  endT: number,
  trail: number,
  random: SketchRandom
): SketchKey[] {
  const steps = [0.35, 0.7, 1];
  return steps.map((share) => {
    const t = startT + (endT - startT) * share;
    const at = positionAt(runner, t);
    const wobble = share === 1 ? 0 : jitter(random, 1.5);
    return key(
      t,
      from.x + (at.x + trail - from.x) * share,
      from.y + (at.y + wobble - from.y) * share
    );
  });
}

export function sealBall(ball: SketchKey[]): SketchKey[] {
  const last = ball[ball.length - 1]!;
  return last[0] >= 1 ? ball : [...ball, key(1, last[1], last[2])];
}

export function drift(
  from: Spot,
  to: Spot,
  share: number,
  endT: number,
  random: SketchRandom,
  spread = 2
): SketchKey[] {
  const target = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  return converge(from, target, endT, random, spread);
}
