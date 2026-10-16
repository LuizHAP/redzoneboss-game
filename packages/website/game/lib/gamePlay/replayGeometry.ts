import { fieldFraction } from './fieldScale';
import type { FieldSpot, SceneSegment } from './replayTypes';

export interface ReplaySize {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Where the ball is on a segment: in the air above its spot on the ground, `lift` px up. */
export interface SegmentPose extends Point {
  ground: Point;
  lift: number;
}

const MAX_ARC_SHARE_OF_CHORD = 0.45;
const SAMPLES = 40;

/** A spot in the offense's frame on the drawn field; turned around when the offense attacks left. */
export function toScreen(spot: FieldSpot, size: ReplaySize, attacksRight: boolean): Point {
  const visual = attacksRight ? spot.yard : 100 - spot.yard;
  const lane = attacksRight ? spot.lane : 1 - spot.lane;
  return { x: fieldFraction(visual) * size.width, y: lane * size.height };
}

/** How high an arc rises: its share of the field's height, never more than 45% of its chord. */
export function arcHeight(segment: SceneSegment, size: ReplaySize, attacksRight: boolean): number {
  if (segment.arc === 0) return 0;
  const a = toScreen(segment.from, size, attacksRight);
  const b = toScreen(segment.to, size, attacksRight);
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  return Math.min(segment.arc * size.height, MAX_ARC_SHARE_OF_CHORD * chord);
}

const lerp = (a: Point, b: Point, u: number): Point => ({
  x: a.x + (b.x - a.x) * u,
  y: a.y + (b.y - a.y) * u,
});

function cubic(points: Point[], u: number): Point {
  const weights = [(1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u ** 2, u ** 3];
  const sum = (axis: 'x' | 'y') => points.reduce((total, p, i) => total + weights[i]! * p[axis], 0);
  return { x: sum('x'), y: sum('y') };
}

/** Two hops: the first to the top over 55% of the way, the second to 45% of it */
function hop(u: number): number {
  return u < 0.55 ? Math.sin((Math.PI * u) / 0.55) : 0.45 * Math.sin((Math.PI * (u - 0.55)) / 0.45);
}

/** The ball at `u` (0 to 1) along a segment: arcs bow upward on the screen, over their ground line. */
export function poseAt(
  segment: SceneSegment,
  u: number,
  size: ReplaySize,
  attacksRight: boolean
): SegmentPose {
  const screen = (spot: FieldSpot) => toScreen(spot, size, attacksRight);
  if (segment.bend) {
    const point = cubic([segment.from, ...segment.bend, segment.to].map(screen), u);
    return { ...point, ground: point, lift: 0 };
  }
  const ground = lerp(screen(segment.from), screen(segment.to), u);
  const top = arcHeight(segment, size, attacksRight);
  const lift = segment.kind === 'bounce' ? top * hop(u) : top * 4 * u * (1 - u);
  return { x: ground.x, y: ground.y - lift, ground, lift };
}

/** The path drawn up to `u`, as SVG polyline points, and an arc's shadow on the ground. */
export function trailPoints(
  segment: SceneSegment,
  u: number,
  size: ReplaySize,
  attacksRight: boolean
): { trail: string; ground: string } {
  const poses = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    poseAt(segment, (u * i) / SAMPLES, size, attacksRight)
  );
  const format = ({ x, y }: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
  return {
    trail: poses.map(format).join(' '),
    ground: poses.map((pose) => format(pose.ground)).join(' '),
  };
}

/** The ball's heading at `u`, in degrees: along the path, nose up while it climbs. */
export function ballAngle(
  segment: SceneSegment,
  u: number,
  size: ReplaySize,
  attacksRight: boolean
): number {
  const ahead = poseAt(segment, Math.min(1, u + 0.02), size, attacksRight);
  const behind = poseAt(segment, Math.max(0, u - 0.02), size, attacksRight);
  const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
  return Number.isFinite(angle) ? angle : 0;
}
