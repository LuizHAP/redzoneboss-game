import type { SketchKey, SketchNamed } from '@endzone/shared/types/playSketch';

import { END_LINE, PUNT_T as T } from './kickConstants';
import { chase, converge, drift, hold, sealBall } from './kickMotionKit';
import { MIDDLE, SNAP_T } from './sketchConstants';
import { fromLineup, jitter, key } from './sketchKeys';
import type { KickInput, KickMotion, KickPlaced, SketchRandom } from './types';

export interface PuntMotionInput {
  input: Extract<KickInput, { kind: 'punt' }>;
  kicking: KickPlaced[];
  receiving: KickPlaced[];
  random: SketchRandom;
}

const GOAL_LINE = 100;

export function puntMotion({ input, kicking, receiving, random }: PuntMotionInput): KickMotion {
  const { los, kickYards } = input;
  const punter = kicking.find((p) => p.role === 'p')!;
  const snapper = kicking.find((p) => p.role === 'ls')!;
  const returner = receiving.find((p) => p.role === 'pr')!;
  const touchback = input.isTouchback;
  const rolled = touchback && los + kickYards <= GOAL_LINE;
  const landX = rolled ? GOAL_LINE - 2 - random.next() * 6 : Math.min(END_LINE, los + kickYards);
  const landY = MIDDLE + jitter(random, 5);
  const endX = input.isReturnTouchdown ? 0 : GOAL_LINE - input.receivingYardLine;
  const endY = landY + jitter(random, 8);
  const keys = new Map<string, SketchKey[]>();

  let run: SketchKey[] = [];
  let endT: number = T.end;
  let tail: SketchKey[];
  let returnerKeys: SketchKey[];
  if (touchback) {
    endT = T.rest;
    tail = [key(endT, rolled ? Math.min(END_LINE, 102 + random.next() * 6) : landX, landY)];
    returnerKeys = hold(returner);
  } else if (input.isFairCatch) {
    endT = T.fairCatch;
    tail = [key(endT, endX, landY)];
    returnerKeys = fromLineup(returner.x, returner.y, [
      ...converge(returner, { x: landX, y: landY }, T.landing, random, 1),
      ...tail,
    ]);
  } else {
    run = [
      key((T.landing + T.end) / 2, (landX + endX) / 2, landY + (endY - landY) * 0.4),
      key(T.end, endX, endY),
    ];
    tail = run;
    returnerKeys = fromLineup(returner.x, returner.y, [
      ...converge(returner, { x: landX, y: landY }, T.landing, random, 1),
      ...run,
    ]);
  }
  keys.set(returner.player.id, returnerKeys);

  const snapAt = { x: snapper.x, y: MIDDLE };
  const kickKeys = (p: KickPlaced) => [
    key(0.2, p.x, MIDDLE),
    key(T.foot, p.x + 1.5, MIDDLE),
    key(0.5, p.x + 2.5, MIDDLE),
  ];
  const gunnerSpot = (p: KickPlaced) => ({ x: landX - 1.5, y: landY + (p.role === 'gl' ? -2 : 2) });
  const gunnerKeys = new Map<string, SketchKey[]>();

  for (const p of kicking) {
    if (p.role === 'p') {
      keys.set(p.player.id, fromLineup(p.x, p.y, kickKeys(p)));
    } else if (p.role === 'gl' || p.role === 'gr') {
      const spot = gunnerSpot(p);
      const moves = [
        ...converge(p, spot, T.landing + 0.06, random, 1.5),
        ...(run.length > 0 ? chase(spot, returnerKeys, T.landing + 0.06, endT, -1.2, random) : []),
      ];
      gunnerKeys.set(p.role, moves);
      keys.set(p.player.id, fromLineup(p.x, p.y, moves));
    } else {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, drift(p, { x: landX, y: landY }, 0.35, endT, random))
      );
    }
  }
  for (const p of receiving) {
    if (p.role === 'pr') continue;
    const gunner = gunnerKeys.get(p.role === 'j1' ? 'gl' : 'gr');
    if (p.role.startsWith('j') && gunner) {
      const at = gunner[0]!;
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [
          ...converge(p, { x: at[1] + 1.5, y: at[2] }, 0.5, random, 1),
          key(endT, at[1] + 6, at[2]),
        ])
      );
    } else {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, drift(p, { x: landX, y: landY }, 0.5, endT, random))
      );
    }
  }

  const ball: SketchKey[] = [
    key(0, snapAt.x, MIDDLE),
    key(SNAP_T, snapAt.x, MIDDLE),
    key(0.2, punter.x, MIDDLE),
    key(T.foot, punter.x + 1.5, MIDDLE),
    key(T.landing, landX, landY),
    ...tail,
  ];
  const named: SketchNamed[] = [{ id: punter.player.id, role: 'punter', from: 0 }];
  if (!touchback) named.push({ id: returner.player.id, role: 'returner', from: T.landing - 0.02 });
  return {
    keys,
    ball: sealBall(ball),
    air: [T.foot, T.landing],
    hotId: touchback ? null : returner.player.id,
    named,
    endT,
  };
}
