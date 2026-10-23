import type { SceneSegment } from './replayTypes';

/** The ball shows at the snap before it moves */
export const SETUP_MS = 200;
export const PASS_AIR_MS = 450;
export const KICK_AIR_MS = 950;
/** The beat at a catch, between the ball in the air and the run after it */
export const CATCH_MS = 80;
export const MARK_IN_MS = 160;
/** What the trail and its marks keep once the replay is over */
export const REST_OPACITY = 0.6;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/** The ball on the ground: 25 ms a yard, never under 250 ms nor over 750. */
export function groundMs(yards: number): number {
  return Math.min(750, Math.max(250, 25 * Math.abs(yards)));
}

/** The run after a catch, quicker than a carry: 18 ms a yard, never under 200 ms nor over 550. */
export function catchRunMs(yards: number): number {
  return Math.min(550, Math.max(200, 18 * Math.abs(yards)));
}

/**
 * How far along its segment the ball is at `time`, 0 to 1: steady in the air, slowing to a stop on
 * the ground, a runner bursting through the hole and slowing at the end of his cut.
 */
export function segmentProgress(segment: SceneSegment, time: number): number {
  const u = clamp01((time - segment.start) / (segment.end - segment.start));
  if (segment.kind !== 'ground') return u;
  return segment.bend ? easeInOut(u) : easeOut(u);
}

/** How far a mark has come in at `time`, 0 to 1. */
export function markProgress(markTime: number, time: number): number {
  return easeOut(clamp01((time - markTime) / MARK_IN_MS));
}
