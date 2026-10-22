import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

// The career's rows all stay: an ended career is archived, not deleted.
export async function endCareer(db: Database, careerId: string): Promise<boolean> {
  const ended = await db
    .update(careers)
    .set({ status: 'ended', endedAt: new Date().toISOString() })
    .where(and(eq(careers.id, careerId), eq(careers.status, 'active')))
    .returning({ id: careers.id });
  return ended.length > 0;
}
