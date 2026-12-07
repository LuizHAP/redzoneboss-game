import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { LeaderCategory } from '@endzone/shared/types/playerPage';
import { inArray } from 'drizzle-orm';

import { ownLeader } from './ownLeader';
import { readCategoryLeaders } from './readCategoryLeaders';
import { readOwnFallback } from './readOwnFallback';
import type { LeaderEntry, LeaderTeam, StatLeaders } from './types';

async function teamsOf(db: Database, rows: LeaderEntry[]): Promise<Record<string, LeaderTeam>> {
  const teamIds = [...new Set(rows.flatMap((row) => (row.teamId !== null ? [row.teamId] : [])))];
  if (teamIds.length === 0) return {};
  const found = await db
    .select({
      id: teams.id,
      city: teams.city,
      name: teams.name,
      abbreviation: teams.abbreviation,
      primaryColor: teams.primaryColor,
      secondaryColor: teams.secondaryColor,
      logoUrl: teams.logoUrl,
    })
    .from(teams)
    .where(inArray(teams.id, teamIds));
  return Object.fromEntries(found.map(({ id, ...team }) => [id, team]));
}

export async function getStatLeaders(
  db: Database,
  input: { seasonId: string; teamId: string; category: LeaderCategory }
): Promise<StatLeaders> {
  const { seasonId, teamId, category } = input;
  const rows = await readCategoryLeaders(db, seasonId, category, teamId);
  const own = ownLeader(rows, teamId);
  const added =
    own === null && rows.length > 0 ? await readOwnFallback(db, seasonId, teamId, category) : null;
  const all = added ? [...rows, added] : rows;

  return {
    category,
    rows: all,
    teams: await teamsOf(db, all),
    ownPlayerId: (own ?? added)?.playerId ?? null,
  };
}
