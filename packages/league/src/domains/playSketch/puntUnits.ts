import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { PUNTER_BACK, PUNTER_FLOOR } from './kickConstants';
import { kickPlayer } from './kickPlayers';
import { fillUnit, required } from './kickUnits';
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
  return [
    slot('ls', line, 0, ['LS', 'C']),
    slot('lg', line, -2.5, ['OG', 'G']),
    slot('rg', line, 2.5, ['OG', 'G']),
    slot('lt', line, -5, ['OT', 'T']),
    slot('rt', line, 5, ['OT', 'T']),
    slot('w1', line, -7.6, ['TE', 'LB']),
    slot('w2', line, 7.6, ['TE', 'LB']),
    slot('gl', los - 0.6, -22, ['CB', 'WR', 'S']),
    slot('gr', los - 0.6, 22, ['CB', 'WR', 'S']),
    slot('pp', los - 4.5, 0, ['RB', 'S', 'TE']),
    slot('p', Math.max(PUNTER_FLOOR, los - PUNTER_BACK), 0, ['P', 'K']),
  ];
}

function receivingSlots(los: number): KickSlot[] {
  const line = los + 1;
  return [
    slot('f1', line, -6, ['DE', 'DT']),
    slot('f2', line, -2, ['DT', 'DE']),
    slot('f3', line, 2, ['DT', 'DE']),
    slot('f4', line, 6, ['DE', 'DT']),
    slot('j1', line + 0.5, -21, ['CB', 'S']),
    slot('j2', line + 0.5, 21, ['CB', 'S']),
    slot('m1', los + 9, -8, ['LB', 'OLB']),
    slot('m2', los + 9, 8, ['LB', 'OLB']),
    slot('v1', los + 20, -9, ['S', 'CB']),
    slot('v2', los + 20, 9, ['S', 'CB']),
    slot('pr', Math.min(98, los + 42), 0, ['WR', 'CB', 'RB', 'S']),
  ];
}

export function puntUnits(
  los: number,
  kicking: SimulationTeamRoster,
  receiving: SimulationTeamRoster,
  punterId?: string
) {
  const punter = required(kickPlayer(kicking, 'p', punterId), 'p');
  const snapper = required(kickPlayer(kicking, 'ls'), 'ls');
  const returner = required(kickPlayer(receiving, 'pr'), 'pr');
  return {
    kicking: fillUnit(kicking, kickingSlots(los), {
      p: punter,
      ...(snapper.id === punter.id ? {} : { ls: snapper }),
    }),
    receiving: fillUnit(receiving, receivingSlots(los), { pr: returner }),
  };
}
