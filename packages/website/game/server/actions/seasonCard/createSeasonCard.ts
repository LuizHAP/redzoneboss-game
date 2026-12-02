'use server';

import { createSeasonCard as storeSeasonCard } from '@endzone/league/services/seasonCard/createSeasonCard';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';
import { getDatabase } from '@game/server/db/database';

import { USERNAME_NOT_CHOSEN } from '@/lib/seasonCard/seasonCardRefusals';

const run = playerAction(
  z.object({}),
  async (player) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    // A sign-in provider's account starts with a name made from its email until the coach picks one.
    if (!player.usernameChosen) {
      throw new ActionRefusal(
        'not_allowed',
        'Choose your username before creating a card',
        undefined,
        USERNAME_NOT_CHOSEN
      );
    }
    const { card, created } = await storeSeasonCard(getDatabase(), {
      userId: player.userId,
      username: player.username,
      careerId: player.career.id,
      seasonId: player.career.seasonId,
      teamId: player.career.teamId,
    });
    if (created) {
      captureServerEvent(player, 'card_generated', {
        card_id: card.id,
        year: card.year,
        finish: card.finish,
        ranked: card.rankingPosition !== null,
      });
    }
    return { id: card.id, year: card.year };
  },
  { name: 'createSeasonCard', soloOnly: true }
);

export async function createSeasonCard(): Promise<ActionResult<OwnSeasonCard>> {
  return run({});
}
