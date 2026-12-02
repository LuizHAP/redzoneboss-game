import type { SketchAlignment, SketchFormation } from '@endzone/shared/types/playSketch';

import type { SketchRandom, Slot } from './types';

export type ScrimmageAlignment = Extract<SketchAlignment, 'base' | 'nickel'>;
export type ScrimmageFormation = Exclude<SketchFormation, 'kickoff' | 'punt' | 'field_goal'>;

const LINE: Slot[] = [
  { role: 'lt', dx: -0.8, dy: -5 },
  { role: 'lg', dx: -0.8, dy: -2.5 },
  { role: 'c', dx: -0.8, dy: 0 },
  { role: 'rg', dx: -0.8, dy: 2.5 },
  { role: 'rt', dx: -0.8, dy: 5 },
];
const WIDE: Slot[] = [
  { role: 'wr1', dx: -0.6, dy: -20.5 },
  { role: 'wr2', dx: -0.6, dy: 20.5 },
];
const TIGHT_END: Slot = { role: 'te', dx: -0.8, dy: 7.6 };
const SLOT_RECEIVER: Slot = { role: 'wr3', dx: -1, dy: -12.5 };

const BACKFIELD: Record<ScrimmageFormation, Slot[]> = {
  shotgun: [
    { role: 'qb', dx: -5, dy: 0 },
    { role: 'rb1', dx: -5, dy: 2.6 },
  ],
  singleback: [
    { role: 'qb', dx: -1.2, dy: 0 },
    { role: 'rb1', dx: -7, dy: 0 },
  ],
  i_form: [
    { role: 'qb', dx: -1.2, dy: 0 },
    { role: 'rb2', dx: -4.5, dy: 0 },
    { role: 'rb1', dx: -7.2, dy: 0 },
  ],
  under_center: [
    { role: 'qb', dx: -1, dy: 0 },
    { role: 'rb2', dx: -4.2, dy: -1.2 },
    { role: 'rb1', dx: -6.5, dy: 0 },
  ],
};

const SHORT_YARDAGE = 2;
const PASSING_DOWN = 7;

export function chooseFormation(
  playType: string,
  down: number,
  distance: number,
  random: SketchRandom
): ScrimmageFormation {
  const roll = random.next();
  if (playType === 'qb_sneak') return 'under_center';
  if (playType === 'screen') return 'shotgun';
  if (playType === 'play_action') return roll < 0.7 ? 'singleback' : 'i_form';
  if (playType === 'pass') {
    if (down === 3 || distance >= PASSING_DOWN) return 'shotgun';
    return roll < 0.7 ? 'shotgun' : 'singleback';
  }
  if (playType === 'draw') return roll < 0.6 ? 'shotgun' : 'singleback';
  if (distance <= SHORT_YARDAGE) return 'i_form';
  return roll < 0.6 ? 'singleback' : roll < 0.85 ? 'shotgun' : 'i_form';
}

/** Eleven offensive slots: two backs take the slot receiver's place. */
export function offenseSlots(formation: ScrimmageFormation): Slot[] {
  const backs = BACKFIELD[formation];
  const receivers = backs.length === 3 ? WIDE : [...WIDE, SLOT_RECEIVER];
  return [...LINE, ...backs, ...receivers, TIGHT_END];
}

export function chooseAlignment(formation: ScrimmageFormation): ScrimmageAlignment {
  return offenseSlots(formation).some((slot) => slot.role === 'wr3') ? 'nickel' : 'base';
}

/** Eleven defensive slots; the corners line up over the wide receivers. */
export function defenseSlots(alignment: ScrimmageAlignment): Slot[] {
  const front: Slot[] = [
    { role: 'de1', dx: 1.3, dy: -6.6 },
    { role: 'dt1', dx: 1.3, dy: -1.8 },
    { role: 'dt2', dx: 1.3, dy: 1.8 },
    { role: 'de2', dx: 1.3, dy: 6.6 },
    { role: 'olb1', dx: 4.8, dy: -7 },
    { role: 'mlb', dx: 4.8, dy: 0 },
  ];
  const back: Slot[] = [
    { role: 'cb1', dx: 6.5, dy: -20 },
    { role: 'cb2', dx: 6.5, dy: 20 },
    { role: 'fs', dx: 13, dy: -6 },
    { role: 'ss', dx: 11.5, dy: 6.5 },
  ];
  const extra: Slot =
    alignment === 'nickel' ? { role: 'nb', dx: 5.5, dy: -12.5 } : { role: 'olb2', dx: 4.8, dy: 7 };
  return [...front, extra, ...back];
}
