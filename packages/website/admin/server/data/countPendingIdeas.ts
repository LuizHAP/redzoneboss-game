import 'server-only';

import { ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { count, eq } from 'drizzle-orm';

export async function countPendingIdeas(db: Database): Promise<number> {
  const [row] = await db
    .select({ pending: count() })
    .from(ideas)
    .where(eq(ideas.moderation, 'pending'));
  return row?.pending ?? 0;
}
