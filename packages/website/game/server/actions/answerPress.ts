'use server';

import { answerPressQuestion } from '@endzone/league/services/press/answerPressQuestion';
import { PRESS_TONES, type PressView } from '@endzone/shared/types/press';
import { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import { playerAction } from './playerAction';
import type { ActionResult } from './types';

import { pressTotalChange } from '@game/lib/press/pressTotalChange';
import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const answerPressInput = z.object({
  questionId: z.string().min(1),
  tone: z.enum(PRESS_TONES),
});

const run = playerAction(
  answerPressInput,
  async (player, { questionId, tone }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const view = await answerPressQuestion(getDatabase(), player.career.id, questionId, tone);
    if (view.answered !== null) {
      captureServerEvent({ ...player, teamId: player.career.teamId }, 'press_answered', {
        kind: view.kind,
        tone: view.answered.tone,
        repeats: view.answered.repeats,
        total_change: pressTotalChange(view.answered.effect),
      });
    }
    return view;
  },
  { name: 'answerPress', soloOnly: true }
);

export async function answerPress(
  input: z.input<typeof answerPressInput>
): Promise<ActionResult<PressView>> {
  return run(input);
}
