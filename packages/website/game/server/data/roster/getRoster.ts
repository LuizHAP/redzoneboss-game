import 'server-only';

import { players, type Player } from '@endzone/database/schema/players';
import { createRosterService } from '@endzone/league/services/roster/createRosterService';
import type { RosterCounts } from '@endzone/league/services/roster/types';
import { eq } from 'drizzle-orm';

import type { TeamRoster } from './types';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

// The league's roster service groups and orders the players; the rows themselves are read here so
// the screen gets every column, typed as the table has them.
export async function getRoster(
  player: TeamPlayer
): Promise<{ roster: TeamRoster; rosterCounts: RosterCounts | null }> {
  const db = getDatabase();
  const [{ roster, rosterCounts }, rows] = await Promise.all([
    createRosterService(db).getTeamRoster({
      teamId: player.teamId,
      includeSalary: false,
      includeCounts: true,
    }),
    db.select().from(players).where(eq(players.teamId, player.teamId)),
  ]);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const rowsOf = (group: { id: string }[]): Player[] =>
    group.flatMap((grouped) => byId.get(grouped.id) ?? []);
  return {
    roster: {
      all: rowsOf(roster.all),
      active: rowsOf(roster.active),
      inactive: rowsOf(roster.inactive),
      injuredReserve: rowsOf(roster.injuredReserve),
      practiceSquad: rowsOf(roster.practiceSquad),
    },
    rosterCounts: rosterCounts ?? null,
  };
}
