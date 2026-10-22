import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';

import type { WeekRosters } from './types';
import { rosterOf } from '../../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../../repositories/roster/rosterScopeOfSeason';

// Every team's active players in the season's career, or only the named teams', in one read.
export async function loadWeekRosters(
  db: Database,
  seasonId: string,
  teamIds?: string[]
): Promise<WeekRosters> {
  const roster = rosterOf(db, await rosterScopeOfSeason(db, seasonId));
  const [players, rows] = await Promise.all([
    db
      .select()
      .from(roster)
      .where(
        and(
          eq(roster.status, 'active'),
          teamIds === undefined ? undefined : inArray(roster.teamId, teamIds)
        )
      ),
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
  return { teams: new Map(rows.map((team) => [team.id, team])), activeByTeam };
}
