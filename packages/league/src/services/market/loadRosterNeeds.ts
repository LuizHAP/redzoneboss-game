import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { RosterNeed, WeekOneRoster } from '@endzone/shared/types/rosterNeeds';
import { eq } from 'drizzle-orm';

import type { MarketScope } from './marketContext';
import { MINIMUM_ACTIVE } from '../../domains/market/marketThresholds/marketThresholds';
import { rosterNeeds } from '../../domains/market/rosterNeeds/rosterNeeds';
import { weekOneShortfall } from '../../domains/market/weekOneShortfall/weekOneShortfall';
import { readTeamPlayers } from '../../repositories/market/marketRows';

export interface RosterNeedsView {
  needs: RosterNeed[];
  weekOne: WeekOneRoster | null;
}

export async function loadRosterNeeds(db: Database, scope: MarketScope): Promise<RosterNeedsView> {
  const [players, [season]] = await Promise.all([
    readTeamPlayers(db, scope.careerId, scope.teamId),
    db
      .select({ status: seasons.status, week: seasons.currentWeek })
      .from(seasons)
      .where(eq(seasons.id, scope.seasonId)),
  ]);
  const active = players.filter((player) => player.status === 'active');
  const shortfall = weekOneShortfall(active.map((player) => player.position));
  const beforeWeekOne = season?.status !== 'completed' && (season?.week ?? 0) <= 1;
  return {
    needs: rosterNeeds(active),
    weekOne: beforeWeekOne && shortfall !== null ? { ...shortfall, minimum: MINIMUM_ACTIVE } : null,
  };
}
