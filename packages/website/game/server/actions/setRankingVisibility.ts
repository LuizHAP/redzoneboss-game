'use server';

import { setRankingVisibility as saveRankingVisibility } from '@endzone/league/services/ranking/setRankingVisibility';
import { z } from 'zod';

import { playerAction } from './playerAction';
import type { ActionResult } from './types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const setRankingVisibilityInput = z.object({ visible: z.boolean() });

const run = playerAction(
  setRankingVisibilityInput,
  async (player, { visible }) => {
    const result = await saveRankingVisibility(getDatabase(), player.userId, visible);
    captureServerEvent(player, 'ranking_visibility_changed', { visible });
    return result;
  },
  { name: 'setRankingVisibility' }
);

export async function setRankingVisibility(
  input: z.input<typeof setRankingVisibilityInput>
): Promise<ActionResult<{ visible: boolean }>> {
  return run(input);
}
