import type { SketchKey } from '@endzone/shared/types/playSketch';

import { FIELD_WIDTH, MIDDLE, PASS_LANES } from './sketchConstants';
import { clampY, fromLineup, jitter, key } from './sketchKeys';
import type { Placed, SketchRandom } from './types';

/** A receiver who is not the target runs one of these, in yards past where he lined up. */
const ROUTE_TREE = [
  { name: 'go', stem: 18, cut: 0 },
  { name: 'out', stem: 8, cut: -7 },
  { name: 'dig', stem: 11, cut: 9 },
  { name: 'curl', stem: 10, cut: 2 },
  { name: 'slant', stem: 4, cut: 8 },
] as const;

export function laneOf(side: keyof typeof PASS_LANES | undefined): number {
  return side ? PASS_LANES[side] * FIELD_WIDTH : MIDDLE;
}

/** The target's route: a stem toward the catch spot, the catch, then the run to the end spot. */
export function targetRoute(
  target: Placed,
  spot: { x: number; y: number; t: number },
  after: SketchKey[]
): SketchKey[] {
  const stemX = spot.x - Math.min(2.5, Math.max(0, spot.x - target.x) * 0.25);
  const stemY = target.y + (spot.y - target.y) * 0.45;
  return fromLineup(target.x, target.y, [
    key(Math.max(0.2, spot.t - 0.12), stemX, stemY),
    key(spot.t, spot.x, spot.y),
    ...after,
  ]);
}

/** Another receiver's route from the tree; "inside" is toward the middle of the field. */
export function treeRoute(receiver: Placed, endT: number, random: SketchRandom): SketchKey[] {
  const route = ROUTE_TREE[Math.floor(random.next() * ROUTE_TREE.length)]!;
  const inside = receiver.y < MIDDLE ? 1 : -1;
  const breakX = receiver.x + route.stem;
  const endY = clampY(receiver.y + route.cut * inside + jitter(random, 1));
  const endX = route.name === 'curl' ? breakX - 2 : breakX + (route.name === 'go' ? 8 : 3);
  return fromLineup(receiver.x, receiver.y, [
    key(0.45, breakX, receiver.y + (route.name === 'slant' ? 2 * inside : 0)),
    key(endT, endX, endY),
  ]);
}

/** A back who stays in to block, then leaks out to the flat. */
export function checkdown(
  back: Placed,
  los: number,
  endT: number,
  random: SketchRandom
): SketchKey[] {
  const side = back.y >= MIDDLE ? 1 : -1;
  return fromLineup(back.x, back.y, [
    key(0.35, los - 1, back.y + side * 2),
    key(endT, los + 3 + jitter(random, 1.5), back.y + side * 11),
  ]);
}
