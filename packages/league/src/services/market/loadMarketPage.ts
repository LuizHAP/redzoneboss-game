import type { Database } from '@endzone/database/types';
import type { FreeAgentRow, MarketFilters, MarketPage } from '@endzone/shared/types/market';

import { loadRosterNeeds } from './loadRosterNeeds';
import { readTeamCap, type MarketScope } from './marketContext';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import { marketWindow } from '../../domains/market/marketWindow/marketWindow';
import { NEED_ORDER } from '../../domains/market/rosterNeeds/rosterNeeds';
import { readFreeAgents, readSeasonStatus } from '../../repositories/market/marketRows';

const PAGE_SIZE = 50;

export const NO_FILTERS: MarketFilters = {
  position: null,
  minOverall: 0,
  maxAge: null,
  view: 'all',
};

export async function loadMarketPage(
  db: Database,
  scope: MarketScope,
  filters: MarketFilters = NO_FILTERS
): Promise<MarketPage> {
  const [{ rules, cap }, status, pool, { needs, weekOne }] = await Promise.all([
    readTeamCap(db, scope),
    readSeasonStatus(db, scope.seasonId),
    readFreeAgents(db, scope.careerId),
    loadRosterNeeds(db, scope),
  ]);
  const needOf = new Map(needs.map((need) => [need.position, NEED_ORDER[need.kind]]));
  const recommended = filters.view === 'recommended';
  const freeAgents: FreeAgentRow[] = pool
    .filter(
      (player) =>
        (filters.position === null || player.position === filters.position) &&
        player.overall >= filters.minOverall &&
        (filters.maxAge === null || player.age <= filters.maxAge) &&
        (!recommended || needOf.has(player.position))
    )
    .map((player) => {
      const ask = askingContract({
        position: player.position,
        overall: player.overall,
        age: player.age,
        unsignedWeeks: player.unsignedWeeks,
        minimumSalary: rules.veteranMinimumSalary,
      });
      return {
        playerId: player.playerId,
        name: player.name,
        position: player.position,
        overall: player.overall,
        age: player.age,
        askSalary: ask.salary,
        askYears: ask.years,
        unsignedWeeks: player.unsignedWeeks,
      };
    })
    .sort(
      (a, b) =>
        (recommended ? needOf.get(a.position)! - needOf.get(b.position)! : 0) ||
        b.overall - a.overall ||
        a.playerId.localeCompare(b.playerId)
    )
    .slice(0, PAGE_SIZE);
  return { window: marketWindow(status), cap, freeAgents, filters, needs, weekOne };
}
