import type { LeagueRules } from '@endzone/database/schema/leagueRules';

import type { MarketPlayer } from '../../repositories/market/marketRows';

export interface RosterCounts {
  active: number;
  practiceSquad: number;
}

export function rosterCounts(roster: readonly MarketPlayer[]): RosterCounts {
  return {
    active: roster.filter((p) => p.status === 'active').length,
    practiceSquad: roster.filter((p) => p.status === 'practice_squad').length,
  };
}

export function isOverLimits(counts: RosterCounts, rules: LeagueRules): boolean {
  return counts.active > rules.activeRosterLimit || counts.practiceSquad > rules.practiceSquadLimit;
}
