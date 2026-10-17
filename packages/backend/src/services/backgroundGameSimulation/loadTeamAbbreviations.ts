import { teams } from '@endzone/database/schema/schema';
import { inArray } from 'drizzle-orm';

import type { BackgroundGameWorker } from './types';

import type { getDatabase } from '@/db/connection';

/** The play-by-play names the teams by these, and reads "Home" and "Away" without them. */
export async function loadTeamAbbreviations(
  db: NonNullable<ReturnType<typeof getDatabase>>,
  worker: BackgroundGameWorker
): Promise<void> {
  const rows = await db
    .select({ id: teams.id, abbreviation: teams.abbreviation })
    .from(teams)
    .where(inArray(teams.id, [worker.homeTeamId, worker.awayTeamId]));
  for (const row of rows) {
    if (row.id === worker.homeTeamId) worker.homeTeamAbbreviation = row.abbreviation;
    if (row.id === worker.awayTeamId) worker.awayTeamAbbreviation = row.abbreviation;
  }
}
