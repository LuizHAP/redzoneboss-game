'use server';

import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { createGameSchema } from '@endzone/shared/schemas';
import type { SeasonTransition } from '@endzone/shared/types/season';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { sendSeasonTransition } from '@game/server/analytics/sendSeasonTransition';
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
    // The week already moved on: a failed analytics read must not turn that into an error.
    await sendSeasonTransition(
      { ...player, teamId: player.career.teamId, career: player.career },
      player.career.seasonId,
      advanced.transition
    ).catch((error: unknown) => console.error('[analytics] season transition not sent:', error));
    return { currentWeek: advanced.currentWeek, transition: advanced.transition };
  },
  { name: 'advanceWeek' }
);

export async function advanceWeek(
  input: z.input<typeof advanceWeekInput>
): Promise<ActionResult<{ currentWeek: number; transition: SeasonTransition }>> {
  return run(input);
}
