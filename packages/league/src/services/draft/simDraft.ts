import { draftPicks } from '@endzone/database/schema/draftPicks';
import { drafts } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';
import type { DraftState } from '@endzone/shared/types/draft';
import { and, eq } from 'drizzle-orm';

import { DraftRefusal } from './draftRefusal';
import { lockDraft, type DraftScope } from './lockDraft';
import { runDraftPicks, type CoachOutcome, type PickStop } from './runDraftPicks';

export type SimMode = 'next' | 'to_my_pick' | 'to_end';

const STOPS: Record<SimMode, PickStop> = { next: 'one', to_my_pick: 'coach', to_end: 'end' };

export async function simDraft(
  tx: Database,
  scope: DraftScope,
  mode: SimMode
): Promise<{
  picks: number;
  state: DraftState;
  coach: CoachOutcome[];
  coachRookies: number | null;
}> {
  const draft = await lockDraft(tx, scope);
  const [slot] = await tx
    .select()
    .from(draftPicks)
    .where(and(eq(draftPicks.draftId, draft.id), eq(draftPicks.overall, draft.currentPick)));
  if (mode !== 'to_end' && slot?.teamId === scope.teamId) {
    throw new DraftRefusal('on_the_clock', 'You are on the clock');
  }
  const result = await runDraftPicks(tx, draft, STOPS[mode]);
  const { picks, coach, coachRookies } = result;
  if (result.completed) return { picks, state: 'complete', coach, coachRookies };
  const [after] = await tx.select().from(drafts).where(eq(drafts.id, draft.id));
  const [next] = await tx
    .select()
    .from(draftPicks)
    .where(and(eq(draftPicks.draftId, draft.id), eq(draftPicks.overall, after!.currentPick)));
  return {
    picks,
    state: next?.teamId === scope.teamId ? 'on_clock' : 'waiting',
    coach,
    coachRookies,
  };
}
