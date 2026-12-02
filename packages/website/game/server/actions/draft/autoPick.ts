'use server';

import { makeCoachPick } from '@endzone/league/services/draft/makeCoachPick';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { captureCoachOutcomes, draftScope, refusing } from './draftSupport';

import { getDatabase } from '@game/server/db/database';

const autoPickInput = z.object({ overall: z.number().int().min(1) });

const run = playerAction(
  autoPickInput,
  async (player, { overall }) => {
    const scope = draftScope(player);
    const result = await refusing(() =>
      getDatabase().transaction((tx) => makeCoachPick(tx, scope, overall, { kind: 'auto' }))
    );
    captureCoachOutcomes(player, scope.teamId, result.coach, result.coachRookies);
    return { completed: result.completed };
  },
  { name: 'autoPick', soloOnly: true }
);

export async function autoPick(
  input: z.input<typeof autoPickInput>
): Promise<ActionResult<{ completed: boolean }>> {
  return run(input);
}
