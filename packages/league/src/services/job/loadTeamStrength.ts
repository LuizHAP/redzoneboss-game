import type { Database } from '@endzone/database/types';

import { lineupStrength } from '../../domains/hub/lineupStrength/lineupStrength';
import type { LineupPlayer } from '../../domains/hub/lineupStrength/types';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';

// The lineup strength of each team: the average overall rating of its starters.
export async function loadTeamRatings(
  db: Database,
  seasonId: string
): Promise<Map<string, number>> {
  const roster = rosterOf(db, await rosterScopeOfSeason(db, seasonId));
  const rows = await db
    .select({
      id: roster.id,
      teamId: roster.teamId,
      position: roster.position,
      overallRating: roster.overallRating,
      isStarter: roster.isStarter,
    })
    .from(roster);
  const byTeam = new Map<string, LineupPlayer[]>();
  for (const { teamId, ...player } of rows) {
    if (teamId === null) continue;
    byTeam.set(teamId, [...(byTeam.get(teamId) ?? []), player]);
  }
  return new Map(
    [...byTeam.entries()].map(([teamId, players]) => [teamId, lineupStrength(players)])
  );
}

// 1 is the strongest of the league's teams; the team id settles a tie so the ranks never move
// between two reads of the same rosters.
export async function loadTeamStrength(
  db: Database,
  seasonId: string
): Promise<Map<string, number>> {
  const ordered = [...(await loadTeamRatings(db, seasonId)).entries()]
    .map(([teamId, strength]) => ({ teamId, strength }))
    .sort((a, b) => b.strength - a.strength || a.teamId.localeCompare(b.teamId));
  return new Map(ordered.map((team, index) => [team.teamId, index + 1]));
}
