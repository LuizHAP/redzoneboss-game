'use server';

import { makeCoachPick } from '@endzone/league/services/draft/makeCoachPick';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { captureCoachOutcomes, draftScope, refusing } from './draftSupport';

import { getDatabase } from '@game/server/db/database';

const makeDraftPickInput = z.object({
  overall: z.number().int().min(1),
  prospectId: z.string().min(1),
});

const run = playerAction(
  makeDraftPickInput,
  async (player, { overall, prospectId }) => {
    const scope = draftScope(player);
    const result = await refusing(() =>
      getDatabase().transaction((tx) =>
        makeCoachPick(tx, scope, overall, { kind: 'prospect', prospectId })
      )
    );
    captureCoachOutcomes(player, scope.teamId, result.coach, result.coachRookies);
    return { completed: result.completed };
  },
  { name: 'makeDraftPick', soloOnly: true }
);

export async function makeDraftPick(
  input: z.input<typeof makeDraftPickInput>
): Promise<ActionResult<{ completed: boolean }>> {
  return run(input);
}
