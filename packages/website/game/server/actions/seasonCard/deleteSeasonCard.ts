'use server';

import { deleteSeasonCard as removeSeasonCard } from '@endzone/league/services/seasonCard/deleteSeasonCard';
import { isSeasonCardId } from '@endzone/shared/utils/seasonCardId';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const deleteSeasonCardInput = z.object({
  cardId: z.string().refine(isSeasonCardId, 'Not a card'),
  place: z.enum(['central', 'card_page']),
});

const run = playerAction(
  deleteSeasonCardInput,
  async (player, { cardId, place }) => {
    if (!(await removeSeasonCard(getDatabase(), cardId, player.userId))) {
      throw new ActionRefusal('not_allowed', 'This card is not yours');
    }
    captureServerEvent(player, 'card_deleted', { card_id: cardId, place });
    return { deleted: true as const };
  },
  { name: 'deleteSeasonCard', allowDismissed: true, ungated: true }
);

export async function deleteSeasonCard(
  input: z.input<typeof deleteSeasonCardInput>
): Promise<ActionResult<{ deleted: true }>> {
  return run(input);
}
