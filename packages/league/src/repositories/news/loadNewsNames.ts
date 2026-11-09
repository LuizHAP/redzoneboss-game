import { players } from '@endzone/database/schema/players';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { NewsTeam } from '../../domains/news/types';

export async function loadTeamNames(db: Database): Promise<Map<string, NewsTeam>> {
  const rows = await db
    .select({ id: teams.id, city: teams.city, name: teams.name, abbreviation: teams.abbreviation })
    .from(teams);
  return new Map(rows.map((row) => [row.id, row]));
}

export async function loadPlayerNames(
  db: Database,
  playerIds: string[]
): Promise<Map<string, string>> {
  if (playerIds.length === 0) return new Map();
  const rows = await db
    .select({ id: players.id, firstName: players.firstName, lastName: players.lastName })
    .from(players)
    .where(inArray(players.id, playerIds));
  return new Map(rows.map((row) => [row.id, `${row.firstName} ${row.lastName}`]));
}
