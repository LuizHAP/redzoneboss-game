import type { SketchKey, SketchNamed } from '@endzone/shared/types/playSketch';

import { fromLineup, jitter, key, positionAt } from './sketchKeys';
import type { OffenseMotion, Placed, SketchRandom } from './types';

const FRONT = new Set(['de1', 'de2', 'dt1', 'dt2']);
const BACKERS = new Set(['olb1', 'olb2', 'mlb']);

export interface DefenseInput {
  defense: Placed[];
  offense: Placed[];
  motion: OffenseMotion;
  los: number;
  creditedId: string | undefined;
  random: SketchRandom;
}

function closestReceiver(p: Placed, offense: Placed[]): Placed | undefined {
  return offense
    .filter((o) => /^(wr|te|rb)/.test(o.slot.role))
    .sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0];
}

/** Rush, coverage and pursuit around what the offense did; the credited player makes the play. */
export function defenseMotion({ defense, offense, motion, los, creditedId, random }: DefenseInput) {
  const keys = new Map<string, SketchKey[]>();
  const { end, endT } = motion;
  const passer = motion.passerId === null ? undefined : motion.keys.get(motion.passerId);
  const rushAt = passer ? positionAt(passer, 0.45) : { x: los - 4, y: end.y };

  for (const p of defense) {
    const toEnd = (share: number) => ({
      x: p.x + (end.x - p.x) * share,
      y: p.y + (end.y - p.y) * share,
    });
    let moves: SketchKey[];
    if (FRONT.has(p.slot.role)) {
      const reach =
        motion.kind === 'run'
          ? { x: los + 0.6, y: p.y + (end.y - p.y) * 0.3 }
          : { x: rushAt.x + 1.5, y: p.y + (rushAt.y - p.y) * 0.5 };
      const late = toEnd(0.35);
      moves = [key(0.45, reach.x, reach.y), key(endT, Math.max(late.x, reach.x - 1), late.y)];
    } else if (BACKERS.has(p.slot.role)) {
      const fill =
        motion.kind === 'run'
          ? { x: los + 1.5, y: p.y + (end.y - p.y) * 0.5 }
          : { x: p.x + 3, y: p.y + jitter(random, 2) };
      const late = toEnd(0.6);
      moves = [key(0.5, fill.x, fill.y), key(endT, late.x + 1.5, late.y)];
    } else {
      const man = closestReceiver(p, offense);
      const manKeys = man === undefined ? undefined : motion.keys.get(man.player.id);
      if (motion.kind !== 'run' && manKeys) {
        const at = (t: number) => positionAt(manKeys, t);
        const mid = at(0.5);
        const late = at(Math.min(endT, 0.85));
        moves = [
          key(0.5, mid.x + 1.8, mid.y + jitter(random, 1)),
          key(endT, late.x + 2, late.y + jitter(random, 1.5)),
        ];
      } else {
        const late = toEnd(0.65);
        moves = [key(0.5, p.x - 1.5, p.y + (end.y - p.y) * 0.2), key(endT, late.x + 3, late.y)];
      }
    }
    keys.set(p.player.id, fromLineup(p.x, p.y, moves));
  }

  const credited = defense.find((p) => p.player.id === creditedId);
  const named: SketchNamed[] = [];
  if (credited) {
    const id = credited.player.id;
    const spot = motion.catchSpot;
    if (motion.kind === 'interception' && spot) {
      keys.set(
        id,
        fromLineup(credited.x, credited.y, [
          key(spot.t - 0.12, spot.x + 2, spot.y),
          key(spot.t, spot.x + 0.5, spot.y),
          key(endT, end.x, end.y),
        ])
      );
      named.push({ id, role: 'interceptor', from: spot.t - 0.02 });
    } else {
      const near = { x: end.x + 3, y: end.y + (credited.y - end.y) * 0.25 };
      keys.set(
        id,
        fromLineup(credited.x, credited.y, [
          key(endT - 0.18, near.x, near.y),
          key(endT, end.x + 0.9, end.y + 0.3),
        ])
      );
      named.push({ id, role: motion.kind === 'sack' ? 'sacker' : 'tackler', from: endT - 0.08 });
    }
  }
  return { keys, named };
}
