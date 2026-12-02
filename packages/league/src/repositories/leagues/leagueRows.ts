import { groups } from '@endzone/database/schema/groups';
import { leagues, type League } from '@endzone/database/schema/leagues';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, inArray, isNotNull, lte } from 'drizzle-orm';

export async function insertLeague(
  tx: Database,
  row: typeof leagues.$inferInsert
): Promise<League> {
  const [inserted] = await tx.insert(leagues).values(row).returning();
  return inserted!;
}

export async function selectLeagueById(db: Database, leagueId: string): Promise<League | null> {
  const [row] = await db.select().from(leagues).where(eq(leagues.id, leagueId));
  return row ?? null;
}

export async function selectLeagueByGroup(db: Database, groupId: string): Promise<League | null> {
  const [row] = await db.select().from(leagues).where(eq(leagues.groupId, groupId));
  return row ?? null;
}

export async function selectLeagueForUpdate(
  tx: Database,
  leagueId: string
): Promise<League | null> {
  const [row] = await tx.select().from(leagues).where(eq(leagues.id, leagueId)).for('update');
  return row ?? null;
}

export async function updateLeagueStatus(
  tx: Database,
  leagueId: string,
  patch: Partial<Pick<League, 'status' | 'startedAt' | 'completedAt'>>
): Promise<void> {
  await tx.update(leagues).set(patch).where(eq(leagues.id, leagueId));
}

export async function setWeekWindow(
  tx: Database,
  leagueId: string,
  window: { weekOpenedAt: string | null; deadlineAt: string | null }
): Promise<void> {
  await tx.update(leagues).set(window).where(eq(leagues.id, leagueId));
}

export async function selectDueLeagues(db: Database, now: Date, limit: number): Promise<League[]> {
  return db
    .select()
    .from(leagues)
    .where(
      and(
        eq(leagues.status, 'running'),
        isNotNull(leagues.deadlineAt),
        lte(leagues.deadlineAt, now.toISOString())
      )
    )
    .orderBy(asc(leagues.deadlineAt))
    .limit(limit);
}

export async function deleteLeague(tx: Database, leagueId: string): Promise<void> {
  await tx.delete(leagues).where(eq(leagues.id, leagueId));
}

export async function selectLeagueGroupIds(db: Database, groupIds: string[]): Promise<Set<string>> {
  if (groupIds.length === 0) return new Set();
  const rows = await db
    .select({ groupId: leagues.groupId })
    .from(leagues)
    .where(inArray(leagues.groupId, groupIds));
  return new Set(rows.map((row) => row.groupId));
}

export async function selectLeagueOwner(
  db: Database,
  leagueId: string
): Promise<{ groupId: string; ownerId: string } | null> {
  const [row] = await db
    .select({ groupId: groups.id, ownerId: groups.ownerId })
    .from(leagues)
    .innerJoin(groups, eq(groups.id, leagues.groupId))
    .where(eq(leagues.id, leagueId));
  return row ?? null;
}
