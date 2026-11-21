import { ROSTER_LIMITS } from '@endzone/shared/constants/app';
import type { TradeSquad } from '@endzone/shared/types/trade';

import type { Placement, TradeRosterPlayer } from '../types';

export interface RosterAfterTrade {
  players: TradeRosterPlayer[];
  placements: Placement[];
}

const LIMIT: Record<TradeSquad, number> = {
  active: ROSTER_LIMITS.ACTIVE_ROSTER,
  practice_squad: ROSTER_LIMITS.PRACTICE_SQUAD,
};

// A received player keeps his squad when it has room, else takes the other one; with no room in
// either he stays in his own, over the limit, for the validation to refuse.
export function rosterAfterTrade(
  team: TradeRosterPlayer[],
  givenIds: string[],
  received: TradeRosterPlayer[]
): RosterAfterTrade {
  const kept = team.filter((player) => !givenIds.includes(player.playerId));
  const count: Record<TradeSquad, number> = {
    active: kept.filter((player) => player.status === 'active').length,
    practice_squad: kept.filter((player) => player.status === 'practice_squad').length,
  };
  const placements: Placement[] = [];
  const arrived: TradeRosterPlayer[] = [];
  for (const player of received) {
    const own: TradeSquad = player.status === 'practice_squad' ? 'practice_squad' : 'active';
    const other: TradeSquad = own === 'active' ? 'practice_squad' : 'active';
    const squad = count[own] < LIMIT[own] ? own : count[other] < LIMIT[other] ? other : own;
    count[squad] += 1;
    placements.push({ playerId: player.playerId, squad });
    arrived.push({ ...player, status: squad, isStarter: false, renewalSalary: null });
  }
  return { players: [...kept, ...arrived], placements };
}
