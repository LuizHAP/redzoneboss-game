'use server';

import { rosterOf } from '@endzone/league/repositories/roster/rosterOf';
import { makeOffer as sendOffer } from '@endzone/league/services/market/makeOffer';
import type { OfferResult } from '@endzone/shared/types/market';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import { playerAction } from './playerAction';
import type { ActionResult } from './types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const makeOfferInput = z.object({
  playerId: z.string().min(1),
  salary: z.number().int().min(0),
  years: z.number().int(),
});

const run = playerAction(
  makeOfferInput,
  async (player, offer) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const db = getDatabase();
    const roster = rosterOf(db, { careerId: player.career.id });
    const [target] = await db
      .select({ position: roster.position })
      .from(roster)
      .where(eq(roster.id, offer.playerId))
      .limit(1);
    const result = await sendOffer(
      db,
      {
        careerId: player.career.id,
        teamId: player.career.teamId,
        seasonId: player.career.seasonId,
      },
      offer
    );
    captureServerEvent({ ...player, teamId: player.career.teamId }, 'free_agent_offer_made', {
      result: result.accepted ? 'accepted' : 'refused',
      reason: result.accepted ? null : result.reason,
      position: target?.position ?? 'unknown',
    });
    return result;
  },
  { name: 'makeOffer', soloOnly: true }
);

export async function makeOffer(
  input: z.input<typeof makeOfferInput>
): Promise<ActionResult<OfferResult>> {
  return run(input);
}
