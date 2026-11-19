import { drafts, type Draft } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import { DraftRefusal } from './draftRefusal';
import { lockCareer } from '../../repositories/market/marketRows';

export interface DraftScope {
  careerId: string;
  teamId: string;
  seasonId: string;
}

export async function lockDraft(tx: Database, scope: DraftScope): Promise<Draft> {
  await lockCareer(tx, scope.careerId);
  const [draft] = await tx
    .select()
    .from(drafts)
    .where(and(eq(drafts.careerId, scope.careerId), eq(drafts.seasonId, scope.seasonId)))
    .for('update');
  if (!draft) throw new DraftRefusal('no_draft', 'There is no draft this year');
  if (draft.status === 'complete') {
    throw new DraftRefusal('draft_complete', 'The draft is already complete');
  }
  return draft;
}
