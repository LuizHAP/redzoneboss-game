import { injuries } from '@endzone/database/schema/injuries';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

export async function healCareerInjuries(
  tx: Database,
  careerId: string
): Promise<{ healed: number }> {
  const healed = await tx
    .update(injuries)
    .set({ status: 'healed' })
    .where(and(eq(injuries.careerId, careerId), eq(injuries.status, 'open')))
    .returning({ id: injuries.id });
  return { healed: healed.length };
}
