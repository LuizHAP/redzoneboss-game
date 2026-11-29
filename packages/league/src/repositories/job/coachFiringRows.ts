import { coachFirings, type CoachFiring } from '@endzone/database/schema/coachFirings';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

export async function insertFirings(db: Database, rows: CoachFiring[]): Promise<CoachFiring[]> {
  if (rows.length === 0) return [];
  return db.insert(coachFirings).values(rows).onConflictDoNothing().returning();
}

export function readFirings(db: Database, seasonId: string): Promise<CoachFiring[]> {
  return db
    .select()
    .from(coachFirings)
    .where(eq(coachFirings.seasonId, seasonId))
    .orderBy(asc(coachFirings.teamId));
}
