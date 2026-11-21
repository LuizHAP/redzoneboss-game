import type { SketchKey } from '@endzone/shared/types/playSketch';

import { FIELD_WIDTH, MAX_X, MIN_X, SNAP_T } from './sketchConstants';

const round = (value: number) => Math.round(value * 100) / 100;

export const clampX = (x: number) => Math.min(MAX_X, Math.max(MIN_X, x));
export const clampY = (y: number) => Math.min(FIELD_WIDTH - 0.8, Math.max(0.8, y));

export function key(t: number, x: number, y: number): SketchKey {
  return [round(t), round(clampX(x)), round(clampY(y))];
}

/** The line-up held until the snap, then the given moves. */
export function fromLineup(x: number, y: number, moves: SketchKey[]): SketchKey[] {
  return [key(0, x, y), key(SNAP_T, x, y), ...moves];
}

/** Where a key list stands at `t`, linearly between keys. */
export function positionAt(keys: SketchKey[], t: number): { x: number; y: number } {
  const first = keys[0]!;
  if (t <= first[0]) return { x: first[1], y: first[2] };
  for (let i = 1; i < keys.length; i += 1) {
    const [t1, x1, y1] = keys[i]!;
    const [t0, x0, y0] = keys[i - 1]!;
    if (t <= t1) {
      const f = (t - t0) / (t1 - t0 || 1);
      return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f };
    }
  }
  const last = keys[keys.length - 1]!;
  return { x: last[1], y: last[2] };
}

/** A small random offset between -spread and spread. */
export function jitter(random: { next(): number }, spread: number): number {
  return (random.next() * 2 - 1) * spread;
}
