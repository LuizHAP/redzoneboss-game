import 'server-only';

import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import { eq } from 'drizzle-orm';

import { teamSummaryColumns, toTeamSummary } from './teamSummary';
import type { FranchiseDetails } from './types';

import { getDatabase } from '@game/server/db/database';

export async function getFranchise(teamId: string): Promise<FranchiseDetails | null> {
  const [row] = await getDatabase()
    .select({
      ...teamSummaryColumns,
      stadiumId: teams.stadiumId,
      stadium: {
        id: stadiums.id,
        name: stadiums.name,
        city: stadiums.city,
        state: stadiums.state,
        capacity: stadiums.capacity,
        surfaceType: stadiums.surfaceType,
        roofType: stadiums.roofType,
      },
    })
    .from(teams)
    .leftJoin(stadiums, eq(teams.stadiumId, stadiums.id))
    .where(eq(teams.id, teamId))
    .limit(1);
  return row === undefined ? null : toTeamSummary(row);
}
