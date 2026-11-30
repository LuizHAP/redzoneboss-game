import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, inArray, notInArray } from 'drizzle-orm';

import type { WeekRosters } from './types';
import { openInjuredPlayerIds } from '../../../repositories/injury/injuryRows';
import { rosterOf } from '../../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../../repositories/roster/rosterScopeOfSeason';

// Every team's active players in the season's career, or only the named teams', in one read. The
// players come in id order: the week's games are seeded, and the storage order a data migration
// reshuffles must not decide how one ends.
export async function loadWeekRosters(
  db: Database,
  seasonId: string,
  teamIds?: string[]
): Promise<WeekRosters> {
  const scope = await rosterScopeOfSeason(db, seasonId);
  const roster = rosterOf(db, scope);
  const injured =
    scope.careerId === null ? new Set<string>() : await openInjuredPlayerIds(db, scope.careerId);
  const [players, rows] = await Promise.all([
    db
      .select()
      .from(roster)
      .where(
        and(
          eq(roster.status, 'active'),
          injured.size === 0 ? undefined : notInArray(roster.id, [...injured]),
          teamIds === undefined ? undefined : inArray(roster.teamId, teamIds)
        )
      )
      .orderBy(asc(roster.id)),
    db
      .select()
      .from(teams)
      .where(teamIds === undefined ? undefined : inArray(teams.id, teamIds)),
  ]);
  const activeByTeam = new Map<string, typeof players>();
  for (const player of players) {
    if (player.teamId === null) continue;
    activeByTeam.set(player.teamId, [...(activeByTeam.get(player.teamId) ?? []), player]);
  }
  return {
    teams: new Map(rows.map((team) => [team.id, team])),
    activeByTeam,
    careerId: scope.careerId,
  };
}
