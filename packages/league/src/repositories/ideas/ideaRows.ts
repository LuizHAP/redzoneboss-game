import { ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { and, asc, count, eq, gt } from 'drizzle-orm';

export async function insertIdea(tx: Database, row: typeof ideas.$inferInsert): Promise<void> {
  await tx.insert(ideas).values(row);
}

export async function countIdeasSince(tx: Database, userId: string, since: Date): Promise<number> {
  const [row] = await tx
    .select({ n: count() })
    .from(ideas)
    .where(and(eq(ideas.userId, userId), gt(ideas.createdAt, since.toISOString())));
  return row?.n ?? 0;
}

export async function selectIdeaDatesSince(
  tx: Database,
  userId: string,
  since: Date
): Promise<string[]> {
  const rows = await tx
    .select({ createdAt: ideas.createdAt })
    .from(ideas)
    .where(and(eq(ideas.userId, userId), gt(ideas.createdAt, since.toISOString())))
    .orderBy(asc(ideas.createdAt), asc(ideas.id));
  return rows.map((row) => new Date(row.createdAt).toISOString());
}
