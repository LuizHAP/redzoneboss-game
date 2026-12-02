import type { PlaySketch, SketchKey, SketchPlayer } from '@endzone/shared/types/playSketch';

import { fieldFraction } from '../fieldScale';

const FIELD_WIDTH = 53.3;
const ROUTE_STEPS = 24;

export interface FramePlayer {
  player: SketchPlayer;
  /** Across the field's length and width, 0 to 1, as drawn */
  x: number;
  y: number;
}

export interface Frame {
  players: FramePlayer[];
  ball: { x: number; y: number; lift: number };
  /** Each route drawn up to now, as drawn points */
  routes: { id: string; hot: boolean; points: [number, number][] }[];
  /** The players the play names whose label is due */
  labelled: string[];
}

const ease = (f: number) => f * f * (3 - 2 * f);

function at(keys: SketchKey[], t: number, smooth = true): [number, number] {
  const first = keys[0]!;
  if (t <= first[0]) return [first[1], first[2]];
  for (let i = 1; i < keys.length; i += 1) {
    const [t1, x1, y1] = keys[i]!;
    const [t0, x0, y0] = keys[i - 1]!;
    if (t <= t1) {
      const raw = (t - t0) / (t1 - t0 || 1);
      const f = smooth ? ease(raw) : raw;
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
    }
  }
  const last = keys[keys.length - 1]!;
  return [last[1], last[2]];
}

/** Sketch coordinates (the offense's yard lines and lanes) to the drawn field, 0 to 1 each way. */
export function toField(x: number, y: number, attacksRight: boolean): [number, number] {
  const visual = attacksRight ? x : 100 - x;
  const lane = attacksRight ? y : FIELD_WIDTH - y;
  return [fieldFraction(visual), lane / FIELD_WIDTH];
}

/** Everything on the field at moment `t` of the play, from the server's keyframes only. */
export function sketchFrame(sketch: PlaySketch, t: number, attacksRight: boolean): Frame {
  const place = (x: number, y: number) => toField(x, y, attacksRight);
  const players = sketch.players.map((player) => {
    const [x, y] = place(...at(player.keys, t));
    return { player, x, y };
  });
  const [bx, by] = at(sketch.ball, t, false);
  const [x, y] = place(bx, by);
  const air = sketch.air;
  const lift =
    air && t > air[0] && t < air[1] ? Math.sin(((t - air[0]) / (air[1] - air[0])) * Math.PI) : 0;
  const snap = sketch.players[0]?.keys[1]?.[0] ?? 0;
  const routes =
    t <= snap
      ? []
      : sketch.players
          .filter((p) => p.route)
          .map((p) => ({
            id: p.id,
            hot: p.id === sketch.hotId,
            points: Array.from({ length: ROUTE_STEPS + 1 }, (_, i) =>
              place(...at(p.keys, snap + ((t - snap) * i) / ROUTE_STEPS))
            ),
          }));
  return {
    players,
    ball: { x, y, lift },
    routes,
    labelled: sketch.named.filter((n) => n.role !== 'rusher' && t >= n.from).map((n) => n.id),
  };
}
