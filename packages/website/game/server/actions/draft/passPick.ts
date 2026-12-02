'use server';

import { makeCoachPick } from '@endzone/league/services/draft/makeCoachPick';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { captureCoachOutcomes, draftScope, refusing } from './draftSupport';

import { getDatabase } from '@game/server/db/database';

const passPickInput = z.object({ overall: z.number().int().min(1) });

const run = playerAction(
  passPickInput,
  async (player, { overall }) => {
    const scope = draftScope(player);
    const result = await refusing(() =>
      getDatabase().transaction((tx) => makeCoachPick(tx, scope, overall, { kind: 'pass' }))
    );
    captureCoachOutcomes(player, scope.teamId, result.coach, result.coachRookies);
    return { completed: result.completed };
  },
  { name: 'passPick', soloOnly: true }
);

export async function passPick(
  input: z.input<typeof passPickInput>
): Promise<ActionResult<{ completed: boolean }>> {
  return run(input);
}
