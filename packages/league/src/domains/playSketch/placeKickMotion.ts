import type { SketchKey, SketchNamed } from '@endzone/shared/types/playSketch';

import { END_LINE, HOLD_BACK, PLACE_T as T, UPRIGHT_LANES, UPRIGHT_REACH } from './kickConstants';
import { converge, drift, sealBall } from './kickMotionKit';
import { FIELD_WIDTH, MIDDLE, SNAP_T } from './sketchConstants';
import { fromLineup, jitter, key } from './sketchKeys';
import type { KickInput, KickMotion, KickPlaced, SketchRandom } from './types';

export interface PlaceKickMotionInput {
  input: Extract<KickInput, { kind: 'field_goal' | 'extra_point' }>;
  kicking: KickPlaced[];
  receiving: KickPlaced[];
  random: SketchRandom;
}

function landingY(input: PlaceKickMotionInput['input'], random: SketchRandom): number {
  if (input.result === 'miss') {
    return FIELD_WIDTH * UPRIGHT_LANES[input.missSide ?? 'left'];
  }
  return MIDDLE + jitter(random, UPRIGHT_REACH * 0.9);
}

export function placeKickMotion({
  input,
  kicking,
  receiving,
  random,
}: PlaceKickMotionInput): KickMotion {
  const { los } = input;
  const blocked = input.result === 'blocked';
  const kicker = kicking.find((p) => p.role === 'k')!;
  const holder = kicking.find((p) => p.role === 'h')!;
  const snapper = kicking.find((p) => p.role === 'ls')!;
  const downT = blocked ? T.blockedDown : T.landing;
  const endT = blocked ? 0.6 : T.end;
  const flightEnd = {
    x: blocked ? los : END_LINE,
    y: blocked ? MIDDLE + jitter(random, 1) : landingY(input, random),
  };
  const keys = new Map<string, SketchKey[]>();

  const rusher = blocked
    ? receiving.filter((p) => p.role.startsWith('b'))[2 + Math.floor(random.next() * 5)]!
    : undefined;
  for (const p of receiving) {
    const moves =
      p === rusher
        ? [
            ...converge(p, { x: flightEnd.x + 0.3, y: flightEnd.y }, downT, random, 1),
            key(endT, flightEnd.x + 0.3, flightEnd.y),
          ]
        : drift(p, { x: los - 1, y: MIDDLE }, 0.6, endT, random);
    keys.set(p.player.id, fromLineup(p.x, p.y, moves));
  }
  for (const p of kicking) {
    if (p.role === 'k') {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [key(0.26, p.x + 1.2, p.y + 0.8), key(T.foot, p.x + 2.4, p.y + 1.4)])
      );
    } else if (p.role !== 'h' && p.role !== 'ls') {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [key(0.4, p.x + 0.4, p.y), key(endT, p.x + 0.8, p.y)])
      );
    }
  }

  const ball: SketchKey[] = [
    key(0, snapper.x, MIDDLE),
    key(SNAP_T, snapper.x, MIDDLE),
    key(0.2, los - HOLD_BACK, holder.y),
    key(T.foot, los - HOLD_BACK, holder.y),
    key(downT, flightEnd.x, flightEnd.y),
  ];
  const named: SketchNamed[] = [{ id: kicker.player.id, role: 'kicker', from: 0 }];
  if (rusher) named.push({ id: rusher.player.id, role: 'rusher', from: T.foot });
  return { keys, ball: sealBall(ball), air: [T.foot, downT], hotId: kicker.player.id, named, endT };
}
