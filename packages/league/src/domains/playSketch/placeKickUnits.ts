import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { HOLD_BACK } from './kickConstants';
import { kickCast } from './kickPlayers';
import { fillUnit } from './kickUnits';
import { MIDDLE } from './sketchConstants';
import type { KickSlot } from './types';

const slot = (role: string, x: number, dy: number, prefer: string[]): KickSlot => ({
  role,
  x,
  y: MIDDLE + dy,
  prefer,
});

function kickingSlots(los: number): KickSlot[] {
  const line = los - 0.8;
  const hold = los - HOLD_BACK;
  return [
    slot('ls', line, 0, ['LS', 'C']),
    slot('lg', line, -2.5, ['OG', 'G']),
    slot('rg', line, 2.5, ['OG', 'G']),
    slot('lt', line, -5, ['OT', 'T']),
    slot('rt', line, 5, ['OT', 'T']),
    slot('te1', line, -7.6, ['TE', 'LB']),
    slot('te2', line, 7.6, ['TE', 'LB']),
    slot('wg1', los - 1.2, -10.5, ['RB', 'TE', 'WR']),
    slot('wg2', los - 1.2, 10.5, ['RB', 'TE', 'WR']),
    slot('h', hold, 0.4, ['P', 'QB']),
    slot('k', hold - 1.3, -1.6, ['K', 'P']),
  ];
}

function blockSlots(los: number): KickSlot[] {
  const front = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map((dy, i) =>
    slot(`b${i + 1}`, los + 1, dy, ['DT', 'DE', 'LB', 'OLB'])
  );
  return [...front, slot('s1', los + 8, -8, ['S', 'CB']), slot('s2', los + 8, 8, ['S', 'CB'])];
}

export function placeKickUnits(
  los: number,
  kicking: SimulationTeamRoster,
  receiving: SimulationTeamRoster,
  kickerId: string | undefined
) {
  const { kicker, snapper, holder } = kickCast(kicking, kickerId);
  return {
    kicking: fillUnit(kicking, kickingSlots(los), { k: kicker, ls: snapper, h: holder }),
    receiving: fillUnit(receiving, blockSlots(los), {}),
  };
}
