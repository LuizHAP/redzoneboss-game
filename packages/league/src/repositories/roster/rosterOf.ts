import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, getTableColumns, isNull, sql, type AnyColumn } from 'drizzle-orm';

import type { RosterScope } from './types';

export const BASE_ROSTER: RosterScope = { careerId: null };

// The previous release starts careers without these columns, so the league's value stands in.
function careerValue(column: AnyColumn, fallback: AnyColumn) {
  return sql<number>`coalesce(${column}, ${fallback})`.mapWith(Number);
}

// Every player with the scope's team, status, contract, depth chart, age and rating, under players'
// own column names, so a roster query reads the same either way.
export function rosterOf(db: Database, scope: RosterScope) {
  if (scope.careerId === null) {
    return db
      .select(getTableColumns(players))
      .from(players)
      .where(isNull(players.careerId))
      .as('roster');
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
      age: careerValue(careerPlayers.age, players.age).as('age'),
      experience: careerValue(careerPlayers.experience, players.experience).as('experience'),
      overallRating: careerValue(careerPlayers.overallRating, players.overallRating).as(
        'overall_rating'
      ),
    })
    .from(players)
    .innerJoin(
      careerPlayers,
      and(eq(careerPlayers.playerId, players.id), eq(careerPlayers.careerId, scope.careerId))
    )
    .as('roster');
}
