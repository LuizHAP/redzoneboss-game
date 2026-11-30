import { groupJoinAttempts } from '@endzone/database/schema/groups';
import type { Database } from '@endzone/database/types';
import { and, eq, gt, lt } from 'drizzle-orm';

export async function insertAttempt(tx: Database, userId: string, at: Date): Promise<void> {
  await tx.insert(groupJoinAttempts).values({ userId, attemptedAt: at.toISOString() });
}

export async function selectAttemptsSince(
  tx: Database,
  userId: string,
  since: Date
): Promise<Date[]> {
  const rows = await tx
    .select({ attemptedAt: groupJoinAttempts.attemptedAt })
    .from(groupJoinAttempts)
    .where(
      and(
        eq(groupJoinAttempts.userId, userId),
        gt(groupJoinAttempts.attemptedAt, since.toISOString())
      )
    );
  return rows.map((row) => new Date(row.attemptedAt));
}

export async function deleteAttemptsBefore(tx: Database, before: Date): Promise<void> {
  await tx.delete(groupJoinAttempts).where(lt(groupJoinAttempts.attemptedAt, before.toISOString()));
}
