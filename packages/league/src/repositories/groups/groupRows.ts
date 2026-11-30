import { groups, type Group } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

export async function insertGroup(
  tx: Database,
  row: typeof groups.$inferInsert
): Promise<Group | null> {
  const [inserted] = await tx
    .insert(groups)
    .values(row)
    .onConflictDoNothing({ target: groups.code })
    .returning();
  return inserted ?? null;
}

export async function selectGroupById(db: Database, groupId: string): Promise<Group | null> {
  const [row] = await db.select().from(groups).where(eq(groups.id, groupId));
  return row ?? null;
}

export async function selectGroupByCode(db: Database, code: string): Promise<Group | null> {
  const [row] = await db.select().from(groups).where(eq(groups.code, code));
  return row ?? null;
}

export async function selectGroupByCodeForUpdate(
  tx: Database,
  code: string
): Promise<Group | null> {
  const [row] = await tx.select().from(groups).where(eq(groups.code, code)).for('update');
  return row ?? null;
}

export async function selectGroupByIdForUpdate(
  tx: Database,
  groupId: string
): Promise<Group | null> {
  const [row] = await tx.select().from(groups).where(eq(groups.id, groupId)).for('update');
  return row ?? null;
}

export async function updateGroupCode(tx: Database, groupId: string, code: string): Promise<void> {
  await tx.update(groups).set({ code }).where(eq(groups.id, groupId));
}

export async function updateGroupOwner(
  tx: Database,
  groupId: string,
  ownerId: string
): Promise<void> {
  await tx.update(groups).set({ ownerId }).where(eq(groups.id, groupId));
}

export async function deleteGroup(tx: Database, groupId: string): Promise<void> {
  await tx.delete(groups).where(eq(groups.id, groupId));
}
