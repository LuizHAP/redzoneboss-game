import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { copyBaseSchedule } from './copyBaseSchedule';
import { readBaseSeason } from './readBaseSeason';
import type { WorldOwner } from './types';

export async function createWorldRows(
  tx: Database,
  input: { careerId: string; seasonId: string; owner: WorldOwner }
): Promise<void> {
  const { careerId, seasonId, owner } = input;
  const base = await readBaseSeason(tx);
  const now = new Date().toISOString();

  await tx.insert(careers).values({
    id: careerId,
    teamId: owner.teamId,
    ...('userId' in owner ? { userId: owner.userId } : { leagueId: owner.leagueId }),
  });
  await tx.insert(seasons).values({
    id: seasonId,
    careerId,
    year: base.year,
    name: base.name,
    status: 'regular',
    currentWeek: 1,
    totalWeeks: base.totalWeeks,
    createdAt: now,
    updatedAt: now,
  });
  await copyBaseSchedule(tx, base, seasonId);
  await tx.execute(
    sql`insert into team_stats (team_id, season_id) select id, ${seasonId} from teams`
  );
  await tx.execute(sql`
    insert into career_players
      (career_id, player_id, team_id, status, salary, contract_years, is_starter,
       depth_chart_position, age, experience, overall_rating)
    select ${careerId}, id, team_id, status, salary, contract_years, is_starter,
      depth_chart_position, age, experience, overall_rating
    from players
    where career_id is null
  `);
}
