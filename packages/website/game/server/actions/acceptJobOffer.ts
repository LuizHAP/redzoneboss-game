'use server';

import { acceptJobOffer as acceptOffer } from '@endzone/league/services/job/acceptJobOffer';
import { loadDismissal } from '@endzone/league/services/job/loadDismissal';
import { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import { playerAction } from './playerAction';
import type { ActionResult } from './types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const acceptJobOfferInput = z.object({ offerId: z.string().min(1) });

const run = playerAction(
  acceptJobOfferInput,
  async (player, { offerId }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const db = getDatabase();
    const dismissal = await loadDismissal(db, player.career.id);
    const { teamId } = await acceptOffer(db, player.career.id, offerId);
    const position = dismissal?.offers.findIndex((offer) => offer.id === offerId) ?? -1;
    if (dismissal !== null && position >= 0) {
      captureServerEvent({ ...player, teamId }, 'job_offer_accepted', {
        position: position + 1,
        offer_strength_rank: dismissal.offers[position]!.strengthRank,
        week: dismissal.week,
      });
    }
    return { teamId };
  },
  { name: 'acceptJobOffer', allowDismissed: true, soloOnly: true }
);

export async function acceptJobOffer(
  input: z.input<typeof acceptJobOfferInput>
): Promise<ActionResult<{ teamId: string }>> {
  return run(input);
}
