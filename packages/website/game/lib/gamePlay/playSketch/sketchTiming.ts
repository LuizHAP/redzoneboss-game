import type { SimulationSpeed } from '../types';

/** Where the play starts (0 the line-up, the snap at fast) and how long it lasts, in milliseconds. */
export interface SketchRun {
  from: number;
  duration: number;
}

const SNAP_T = 0.12;
export const DETAILED_MS = 4200;
export const SLOW_MOTION = 2.2;

/**
 * The automatic play at each speed, inside the pause the game already makes: from the snap in the
 * replay's own length, or with the line-up within detailed's longer wait. None at instant.
 */
export function sketchRunOf(speed: SimulationSpeed, replayMs: number): SketchRun | null {
  if (speed === 'instant') return null;
  return speed === 'detailed'
    ? { from: 0, duration: DETAILED_MS }
    : { from: SNAP_T, duration: replayMs };
}

/** A replay always shows the line-up, at the length of a detailed play. */
export function replayRunOf(slow: boolean): SketchRun {
  return { from: 0, duration: DETAILED_MS * (slow ? SLOW_MOTION : 1) };
}

/** The moment of the play `elapsed` milliseconds into a run. */
export function momentOf(run: SketchRun, elapsed: number): number {
  return run.from + (1 - run.from) * Math.min(1, Math.max(0, elapsed / run.duration));
}
