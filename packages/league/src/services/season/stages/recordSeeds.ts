import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import type { TeamPlacement } from './types';

// One statement for the whole league: the pooler runs a single query at a time.
export async function recordSeeds(
  tx: Database,
  seasonId: string,
  placements: TeamPlacement[]
): Promise<void> {
  const rows = sql.join(
    placements.map(
      ({ teamId, divisionRank, seed }) =>
        sql`(${teamId}::text, ${divisionRank}::integer, ${seed}::integer)`
    ),
    sql`, `
  );
  await tx.execute(sql`
    update ${teamStats}
    set division_rank = placement.division_rank, playoff_seed = placement.seed,
      updated_at = now()::text
    from (values ${rows}) as placement (team_id, division_rank, seed)
    where ${teamStats.seasonId} = ${seasonId} and ${teamStats.teamId} = placement.team_id
  `);
}
