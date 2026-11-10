import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { CareerAlreadyActiveError } from './careerAlreadyActiveError';
import { copyBaseSchedule } from './copyBaseSchedule';
import { readActiveCareer } from './readActiveCareer';
import { readBaseSeason } from './readBaseSeason';
import type { ActiveCareer } from './types';
import { openFirstGameQuestion } from '../press/openFirstGameQuestion';

export async function startCareer(
  db: Database,
  userId: string,
  teamId: string
): Promise<ActiveCareer> {
  return db.transaction(async (tx) => {
    if ((await readActiveCareer(tx, userId)) !== null) {
      throw new CareerAlreadyActiveError();
    }
    const base = await readBaseSeason(tx);
    const careerId = uuidv4();
    const seasonId = uuidv4();
    const now = new Date().toISOString();

    await tx.insert(careers).values({ id: careerId, userId, teamId });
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
    await openFirstGameQuestion(tx, { careerId, seasonId, teamId });
    return { id: careerId, teamId, seasonId };
  });
}
