'use server';

import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { createGameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const advanceWeekInput = z.object({ week: createGameSchema.shape.week });

const run = playerAction(
  advanceWeekInput,
  async (player, { week }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const advanced = await advanceSeasonWeek(getDatabase(), {
      seasonId: player.career.seasonId,
      week,
    });
    captureServerEvent(player, 'week_advanced', { week: advanced.currentWeek });
    return { currentWeek: advanced.currentWeek };
  },
  { name: 'advanceWeek' }
);

export async function advanceWeek(
  input: z.input<typeof advanceWeekInput>
): Promise<ActionResult<{ currentWeek: number }>> {
  return run(input);
}
