import { seasons, type Season } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const REGULAR_SEASON_WEEKS = 18;

// The next year of the career: regular season at week 1 and every record at 0-0.
export async function openNextSeason(tx: Database, completed: Season): Promise<Season> {
  const year = completed.year + 1;
  const now = new Date().toISOString();
  const [season] = await tx
    .insert(seasons)
    .values({
      id: uuidv4(),
      careerId: completed.careerId,
      year,
      name: `${year} NFL Season`,
      status: 'regular',
      currentWeek: 1,
      totalWeeks: REGULAR_SEASON_WEEKS,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  await tx.execute(
    sql`insert into team_stats (team_id, season_id) select id, ${season!.id} from teams`
  );
  return season!;
}
