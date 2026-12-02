import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { KICKOFF_SPOT } from './kickConstants';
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

const COVERAGE_PREFER = ['S', 'CB', 'LB', 'OLB', 'WR', 'RB', 'TE'];
const SETUP_PREFER = ['LB', 'OLB', 'DE', 'DT', 'S', 'CB', 'TE', 'OG'];

function kickingSlots(): KickSlot[] {
  const across = [-22, -17, -12, -7, -2.5, 2.5, 7, 12, 17, 22];
  return [
    slot('k', KICKOFF_SPOT - 5, 0, ['K', 'P']),
    ...across.map((dy, i) => slot(`c${i + 1}`, 60, dy, COVERAGE_PREFER)),
  ];
}

function receivingSlots(): KickSlot[] {
  const front = [-20, -10, 0, 10, 20].map((dy, i) => slot(`u${i + 1}`, 65, dy, SETUP_PREFER));
  const second = [-15, -5, 5, 15].map((dy, i) => slot(`u${i + 6}`, 70, dy, SETUP_PREFER));
  return [
    ...front,
    ...second,
    slot('kr', 97, 0, ['WR', 'CB', 'RB', 'S']),
    slot('kr2', 93, 8, ['WR', 'CB', 'RB', 'S']),
  ];
}

export function kickoffUnits(kicking: SimulationTeamRoster, receiving: SimulationTeamRoster) {
  const kicker = required(kickPlayer(kicking, 'k'), 'k');
  const returner = required(kickPlayer(receiving, 'kr'), 'kr');
  return {
    kicking: fillUnit(kicking, kickingSlots(), { k: kicker }),
    receiving: fillUnit(receiving, receivingSlots(), { kr: returner }),
  };
}
