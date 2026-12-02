import type { SketchKey } from '@endzone/shared/types/playSketch';

import { END_LINE, KICKOFF_SPOT, KICKOFF_T as T } from './kickConstants';
import { chase, converge, drift, hold, sealBall } from './kickMotionKit';
import { MIDDLE, SNAP_T } from './sketchConstants';
import { fromLineup, jitter, key } from './sketchKeys';
import type { KickInput, KickMotion, KickPlaced, SketchRandom } from './types';

export interface KickoffMotionInput {
  input: Extract<KickInput, { kind: 'kickoff' }>;
  kicking: KickPlaced[];
  receiving: KickPlaced[];
  random: SketchRandom;
}

export function kickoffMotion({
  input,
  kicking,
  receiving,
  random,
}: KickoffMotionInput): KickMotion {
  const kicker = kicking.find((p) => p.role === 'k')!;
  const returner = receiving.find((p) => p.role === 'kr')!;
  const touchback = input.isTouchback;
  const landX = Math.min(END_LINE, KICKOFF_SPOT + input.kickDistance);
  const landY = MIDDLE + jitter(random, 8);
  const endX = input.isReturnTouchdown ? 0 : 100 - input.startingYardLine;
  const endY = landY + jitter(random, 8);
  const keys = new Map<string, SketchKey[]>();

  const run: SketchKey[] = touchback
    ? []
    : [
        key((T.landing + T.end) / 2, (landX + endX) / 2, landY + (endY - landY) * 0.4),
        key(T.end, endX, endY),
      ];
  const endT = touchback ? T.rest : T.end;
  const returnerKeys = touchback
    ? hold(returner)
    : fromLineup(returner.x, returner.y, [
        ...converge(returner, { x: landX, y: landY }, T.landing, random, 1),
        ...run,
      ]);
  keys.set(returner.player.id, returnerKeys);

  keys.set(
    kicker.player.id,
    fromLineup(kicker.x, kicker.y, [
      key(T.foot, KICKOFF_SPOT, MIDDLE),
      key(0.5, KICKOFF_SPOT + 3, MIDDLE),
    ])
  );
  for (const p of kicking) {
    if (p.role === 'k') continue;
    const moves = touchback
      ? drift(p, { x: landX - 8, y: p.y }, 1, endT, random)
      : chase(p, returnerKeys, SNAP_T, endT, -2, random);
    keys.set(p.player.id, fromLineup(p.x, p.y, moves));
  }
  for (const p of receiving) {
    if (p.role === 'kr') continue;
    const moves =
      p.role === 'kr2'
        ? converge(p, { x: p.x - 3, y: p.y }, T.landing, random, 1)
        : drift(p, { x: landX, y: landY }, 0.45, endT, random);
    keys.set(p.player.id, fromLineup(p.x, p.y, moves));
  }

  const restX = Math.min(END_LINE, Math.max(landX, 100) + 1 + random.next() * 2);
  const ball: SketchKey[] = [
    key(0, KICKOFF_SPOT, MIDDLE),
    key(SNAP_T, KICKOFF_SPOT, MIDDLE),
    key(T.foot, KICKOFF_SPOT, MIDDLE),
    key(T.landing, landX, landY),
    ...(touchback ? [key(T.rest, restX, landY)] : run),
  ];
  return {
    keys,
    ball: sealBall(ball),
    air: [T.foot, T.landing],
    hotId: touchback ? null : returner.player.id,
    named: [
      { id: kicker.player.id, role: 'kicker', from: 0 },
      ...(touchback
        ? []
        : [{ id: returner.player.id, role: 'returner' as const, from: T.landing - 0.02 }]),
    ],
    endT,
  };
}
