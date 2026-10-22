import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, getTableColumns } from 'drizzle-orm';

import type { RosterScope } from './types';

export const BASE_ROSTER: RosterScope = { careerId: null };

// Every player with the scope's team, status, contract and depth chart, under players' own column
// names, so a roster query reads the same either way.
export function rosterOf(db: Database, scope: RosterScope) {
  if (scope.careerId === null) {
    return db.select(getTableColumns(players)).from(players).as('roster');
  }
  return db
    .select({
      ...getTableColumns(players),
      teamId: careerPlayers.teamId,
      status: careerPlayers.status,
      salary: careerPlayers.salary,
      contractYears: careerPlayers.contractYears,
      isStarter: careerPlayers.isStarter,
      depthChartPosition: careerPlayers.depthChartPosition,
    })
    .from(players)
    .innerJoin(
      careerPlayers,
      and(eq(careerPlayers.playerId, players.id), eq(careerPlayers.careerId, scope.careerId))
    )
    .as('roster');
}
