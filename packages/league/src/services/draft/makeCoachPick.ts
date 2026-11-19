import { draftPicks } from '@endzone/database/schema/draftPicks';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import { DraftRefusal } from './draftRefusal';
import { lockDraft, type DraftScope } from './lockDraft';
import { runDraftPicks, type CoachPlan, type RunResult } from './runDraftPicks';

export async function makeCoachPick(
  tx: Database,
  scope: DraftScope,
  overall: number,
  plan: CoachPlan
): Promise<RunResult> {
  const draft = await lockDraft(tx, scope);
  if (draft.currentPick !== overall) {
    throw new DraftRefusal('stale_pick', 'The draft moved on: reload it');
  }
  const [slot] = await tx
    .select()
    .from(draftPicks)
    .where(and(eq(draftPicks.draftId, draft.id), eq(draftPicks.overall, overall)));
  if (slot?.teamId !== scope.teamId) {
    throw new DraftRefusal('not_your_pick', 'This pick is not yours');
  }
  return runDraftPicks(tx, draft, 'one', plan);
}
