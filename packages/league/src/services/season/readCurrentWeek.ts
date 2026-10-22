import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';

// findCurrentWeek's rule in the database: one number instead of every game of the season.
export async function readCurrentWeek(db: Database, seasonId: string): Promise<number> {
  const [row] = await db
    .select({
      week: sql<number>`coalesce(min(${games.week}) filter (where ${games.status} <> 'completed'), max(${games.week}) + 1, 1)`.mapWith(
        Number
      ),
    })
    .from(games)
    .where(eq(games.seasonId, seasonId));
  return row?.week ?? 1;
}
