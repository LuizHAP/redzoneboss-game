'use server';

import { answerEmployedOffer as answer } from '@endzone/league/services/job/employedOffer/answerEmployedOffer';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const answerEmployedOfferInput = z.object({
  offerId: z.string().min(1),
  answer: z.enum(['accept', 'decline']),
});

const run = playerAction(
  answerEmployedOfferInput,
  async (player, input) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const result = await answer(getDatabase(), player.career.id, input.offerId, input.answer);
    captureServerEvent(player, 'employed_offer_answered', {
      answer: result.answer,
      rank_gap: result.rankGap,
    });
    return { status: result.answer === 'accepted' ? ('taken' as const) : ('declined' as const) };
  },
  { name: 'answerEmployedOffer', soloOnly: true }
);

export async function answerEmployedOffer(
  input: z.input<typeof answerEmployedOfferInput>
): Promise<ActionResult<{ status: 'taken' | 'declined' }>> {
  return run(input);
}
