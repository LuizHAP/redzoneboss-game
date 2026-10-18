'use server';

import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { createGameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const advanceWeekInput = z.object({ week: createGameSchema.shape.week });

const run = playerAction(advanceWeekInput, async (_player, { week }) => {
  const advanced = await advanceSeasonWeek(getDatabase(), { week });
  return { currentWeek: advanced.currentWeek };
});

export async function advanceWeek(
  input: z.input<typeof advanceWeekInput>
): Promise<ActionResult<{ currentWeek: number }>> {
  return run(input);
}
