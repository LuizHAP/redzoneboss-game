'use server';

import { offerRenewal as sendRenewal } from '@endzone/league/services/renewal/offerRenewal';
import type { RenewalResult } from '@endzone/shared/types/renewal';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const offerRenewalInput = z.object({
  playerId: z.string().min(1),
  salary: z.number().int().min(0),
  years: z.number().int(),
});

const run = playerAction(
  offerRenewalInput,
  async (player, offer) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const result = await sendRenewal(
      getDatabase(),
      {
        careerId: player.career.id,
        teamId: player.career.teamId,
        seasonId: player.career.seasonId,
      },
      offer
    );
    const level = !result.accepted && result.interest !== 'hot' ? result.interest : undefined;
    captureServerEvent({ ...player, teamId: player.career.teamId }, 'renewal_offered', {
      result: result.accepted
        ? 'accepted'
        : result.reason === 'interest_low'
          ? 'refused'
          : 'invalid',
      interest: level ?? null,
    });
    return result;
  },
  { name: 'offerRenewal', soloOnly: true }
);

export async function offerRenewal(
  input: z.input<typeof offerRenewalInput>
): Promise<ActionResult<RenewalResult>> {
  return run(input);
}
