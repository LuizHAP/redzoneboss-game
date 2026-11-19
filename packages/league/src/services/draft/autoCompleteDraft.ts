import { drafts } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import { runDraftPicks } from './runDraftPicks';
import { lockCareer } from '../../repositories/market/marketRows';

export async function autoCompleteDraft(
  tx: Database,
  careerId: string,
  seasonId: string
): Promise<void> {
  await lockCareer(tx, careerId);
  const [draft] = await tx
    .select()
    .from(drafts)
    .where(and(eq(drafts.careerId, careerId), eq(drafts.seasonId, seasonId)))
    .for('update');
  if (!draft || draft.status === 'complete') return;
  await runDraftPicks(tx, draft, 'end');
}
