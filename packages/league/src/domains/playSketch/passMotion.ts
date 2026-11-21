import type { SketchKey, SketchNamed } from '@endzone/shared/types/playSketch';

import { checkdown, laneOf, targetRoute, treeRoute } from './routes';
import { MIDDLE, SNAP_T } from './sketchConstants';
import { clampY, fromLineup, jitter, key, positionAt } from './sketchKeys';
import type { OffenseMotion, Placed, SketchOutcome, SketchRandom } from './types';

const END_T = 0.95;
const SACK_T = 0.6;
const LINEMEN = new Set(['lt', 'lg', 'c', 'rg', 'rt']);

export interface PassInput {
  playType: string;
  outcome: SketchOutcome;
  los: number;
  offense: Placed[];
  random: SketchRandom;
}

function dropBack(qb: Placed, los: number, playType: string): SketchKey[] {
  const fake = playType === 'play_action' ? [key(0.22, qb.x - 1.5, qb.y + 1.5)] : [];
  const depth = qb.x < los - 3 ? qb.x - 2 : los - 6.5;
  return fromLineup(qb.x, qb.y, [
    ...fake,
    key(0.32, depth, MIDDLE),
    key(END_T, depth + 0.6, MIDDLE - 0.4),
  ]);
}

function blockers(offense: Placed[], keys: Map<string, SketchKey[]>, skip: Set<string>) {
  for (const p of offense) {
    if (!LINEMEN.has(p.slot.role) || skip.has(p.player.id)) continue;
    const out = p.y < MIDDLE ? -0.8 : p.y > MIDDLE ? 0.8 : 0;
    keys.set(
      p.player.id,
      fromLineup(p.x, p.y, [key(0.4, p.x - 1.4, p.y + out), key(END_T, p.x - 1.8, p.y + out)])
    );
  }
}

/** A pass, a screen, play action or a sack: the target runs to the catch spot the engine chose. */
export function passMotion({ playType, outcome, los, offense, random }: PassInput): OffenseMotion {
  const qb =
    offense.find((p) => p.player.id === outcome.primaryPlayerId) ??
    offense.find((p) => p.slot.role === 'qb')!;
  const keys = new Map<string, SketchKey[]>();
  const endX = los + outcome.yardsGained;
  const passer: SketchNamed = { id: qb.player.id, role: 'passer', from: 0 };

  if (outcome.result === 'sack' || outcome.airYards === undefined) {
    const sackY = MIDDLE + jitter(random, 2);
    keys.set(
      qb.player.id,
      fromLineup(qb.x, qb.y, [key(0.3, Math.max(endX, los - 7), MIDDLE), key(SACK_T, endX, sackY)])
    );
    blockers(offense, keys, new Set());
    for (const p of offense)
      if (!keys.has(p.player.id)) keys.set(p.player.id, treeRoute(p, END_T, random));
    const ball = [
      key(0, los, MIDDLE),
      key(SNAP_T, los, MIDDLE),
      key(0.2, qb.x, qb.y),
      key(0.3, Math.max(endX, los - 7), MIDDLE),
      key(SACK_T, endX, sackY),
      key(1, endX, sackY),
    ];
    return {
      keys,
      ball,
      air: null,
      hotId: null,
      named: [passer],
      endT: SACK_T + 0.02,
      end: { x: endX, y: sackY },
      catchSpot: null,
      passerId: qb.player.id,
      kind: 'sack',
    };
  }

  const target =
    offense.find((p) => p.player.id === outcome.secondaryPlayerId) ??
    offense.find((p) => p.slot.role === 'wr1')!;
  const throwT = playType === 'screen' ? 0.3 : playType === 'play_action' ? 0.45 : 0.4;
  const flight = Math.min(0.3, Math.max(0.1, 0.08 + 0.006 * Math.abs(outcome.airYards)));
  const catchT = Math.round((throwT + flight) * 100) / 100;
  const spot = {
    x: los + outcome.airYards,
    y: clampY(laneOf(outcome.passSide) + jitter(random, 2)),
    t: catchT,
  };
  const kind =
    outcome.result === 'incomplete'
      ? 'incomplete'
      : outcome.result === 'interception'
        ? 'interception'
        : 'pass';
  const end =
    kind === 'incomplete'
      ? { x: spot.x, y: spot.y }
      : kind === 'interception'
        ? {
            x: outcome.isScoring ? -5 : spot.x - (outcome.returnYards ?? 0),
            y: clampY(spot.y + jitter(random, 4)),
          }
        : { x: endX, y: clampY(spot.y + jitter(random, 4)) };
  const endT = kind === 'incomplete' ? catchT + 0.03 : END_T;
  const after =
    kind === 'pass'
      ? [key(endT, end.x, end.y)]
      : [key(Math.min(1, catchT + 0.08), spot.x + 1.5, spot.y)];

  keys.set(qb.player.id, dropBack(qb, los, playType));
  keys.set(target.player.id, targetRoute(target, spot, after));
  blockers(offense, keys, new Set([target.player.id]));
  for (const p of offense) {
    if (keys.has(p.player.id)) continue;
    keys.set(
      p.player.id,
      p.slot.role.startsWith('rb') ? checkdown(p, los, END_T, random) : treeRoute(p, END_T, random)
    );
  }

  const qbKeys = keys.get(qb.player.id)!;
  const release = positionAt(qbKeys, throwT);
  const ball: SketchKey[] = [
    key(0, los, MIDDLE),
    key(SNAP_T, los, MIDDLE),
    key(0.2, qb.x, qb.y),
    ...qbKeys.filter(([t]) => t > 0.2 && t < throwT),
    key(throwT, release.x, release.y),
    key(catchT, spot.x, spot.y),
    key(endT, end.x, end.y),
    key(1, end.x, end.y),
  ];
  const named: SketchNamed[] = [passer];
  if (kind !== 'interception')
    named.push({ id: target.player.id, role: 'receiver', from: catchT - 0.04 });
  return {
    keys,
    ball,
    air: [throwT, catchT],
    hotId: target.player.id,
    named,
    endT,
    end,
    catchSpot: spot,
    passerId: qb.player.id,
    kind,
  };
}
