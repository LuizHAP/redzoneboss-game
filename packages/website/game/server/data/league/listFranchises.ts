import 'server-only';

import { teams } from '@endzone/database/schema/teams';

import { teamSummaryColumns, toTeamSummary } from './teamSummary';
import type { Franchise } from './types';

import { getDatabase } from '@game/server/db/database';

export async function listFranchises(): Promise<Franchise[]> {
  const rows = await getDatabase()
    .select({ ...teamSummaryColumns, stadiumId: teams.stadiumId })
    .from(teams)
    .orderBy(teams.conference, teams.division, teams.name);
  return rows.map(toTeamSummary);
}
