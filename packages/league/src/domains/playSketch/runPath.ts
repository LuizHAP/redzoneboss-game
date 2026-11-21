import type { SketchKey } from '@endzone/shared/types/playSketch';

import { MIDDLE, RUN_GAPS, SNAP_T } from './sketchConstants';
import { clampY, fromLineup, jitter, key } from './sketchKeys';
import type { OffenseMotion, Placed, SketchOutcome, SketchRandom } from './types';

const HANDOFF_T = 0.28;
const LINE_T = 0.5;
const END_T = 0.95;
const LINEMEN = new Set(['lt', 'lg', 'c', 'rg', 'rt']);

export interface RunInput {
  playType: string;
  outcome: SketchOutcome;
  los: number;
  offense: Placed[];
  random: SketchRandom;
}

/** A run, a draw or a sneak: the carrier goes through the side the engine chose to the end spot. */
export function runMotion({ playType, outcome, los, offense, random }: RunInput): OffenseMotion {
  const sneak = playType === 'qb_sneak';
  const qb = offense.find((p) => p.slot.role === 'qb')!;
  const carrier =
    offense.find((p) => p.player.id === outcome.primaryPlayerId) ??
    (sneak ? qb : offense.find((p) => p.slot.role === 'rb1')!);
  const shift = RUN_GAPS[outcome.runSide ?? 'middle'];
  const gapY = MIDDLE + shift;
  const endX = los + outcome.yardsGained;
  const endY = clampY(gapY + shift * 0.4 + jitter(random, 2.5));
  const keys = new Map<string, SketchKey[]>();

  for (const p of offense) {
    if (p === carrier) continue;
    if (p === qb) {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [
          key(HANDOFF_T, los - 3.5, MIDDLE + shift * 0.25 + (shift >= 0 ? -1 : 1)),
          key(0.6, p.x - 2, p.y - shift * 0.3),
        ])
      );
    } else if (LINEMEN.has(p.slot.role)) {
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [
          key(LINE_T, p.x + 1.8, p.y + shift * 0.25),
          key(END_T, p.x + 2.6, p.y + shift * 0.35),
        ])
      );
    } else {
      const inward = p.y < MIDDLE ? 1.5 : -1.5;
      keys.set(
        p.player.id,
        fromLineup(p.x, p.y, [
          key(0.6, p.x + 4, p.y + inward),
          key(END_T, p.x + 5.5, p.y + inward * 1.5),
        ])
      );
    }
  }

  const path: SketchKey[] = sneak
    ? [
        key(0.4, los + 0.6, MIDDLE + jitter(random, 0.8)),
        key(END_T, endX, MIDDLE + jitter(random, 1.5)),
      ]
    : [
        key(HANDOFF_T, los - 4, MIDDLE + shift * 0.3),
        ...(endX > los + 1 ? [key(LINE_T, los + 0.5, gapY)] : []),
        key(END_T, endX, endY),
      ];
  const carrierKeys = fromLineup(carrier.x, carrier.y, path);
  keys.set(carrier.player.id, carrierKeys);

  const snapTo = sneak ? [] : [key(0.2, qb.x, qb.y)];
  const ball: SketchKey[] = [
    key(0, los, MIDDLE),
    key(SNAP_T, los, MIDDLE),
    ...snapTo,
    ...carrierKeys.filter(([t]) => t >= (sneak ? 0.4 : HANDOFF_T)),
    key(1, endX, carrierKeys[carrierKeys.length - 1]![2]),
  ];
  const last = carrierKeys[carrierKeys.length - 1]!;
  return {
    keys,
    ball,
    air: null,
    hotId: carrier.player.id,
    named: [{ id: carrier.player.id, role: 'carrier', from: 0 }],
    endT: END_T,
    end: { x: last[1], y: last[2] },
    catchSpot: null,
    passerId: null,
    kind: 'run',
  };
}
