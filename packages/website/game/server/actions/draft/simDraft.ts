'use server';

import { simDraft as simulateDraft } from '@endzone/league/services/draft/simDraft';
import type { DraftState } from '@endzone/shared/types/draft';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { captureCoachOutcomes, draftScope, refusing } from './draftSupport';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const simDraftInput = z.object({ mode: z.enum(['next', 'to_my_pick', 'to_end']) });

const run = playerAction(
  simDraftInput,
  async (player, { mode }) => {
    const scope = draftScope(player);
    const result = await refusing(() =>
      getDatabase().transaction((tx) => simulateDraft(tx, scope, mode))
    );
    captureServerEvent({ ...player, teamId: scope.teamId }, 'draft_simulated', {
      mode,
      picks: result.picks,
    });
    captureCoachOutcomes(player, scope.teamId, result.coach, result.coachRookies);
    return { picks: result.picks, state: result.state };
  },
  { name: 'simDraft', soloOnly: true }
);

export async function simDraft(
  input: z.input<typeof simDraftInput>
): Promise<ActionResult<{ picks: number; state: DraftState }>> {
  return run(input);
}
