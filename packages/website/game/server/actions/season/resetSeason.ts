'use server';

import { resetSeason as resetLeagueSeason } from '@endzone/league/services/season/resetSeason';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.undefined(),
  async (player) => {
    if (!developmentToolsEnabled(player.admin)) {
      throw new ActionRefusal('not_allowed', 'Resetting the season is a development tool');
    }
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const reset = await resetLeagueSeason(getDatabase(), { seasonId: player.career.seasonId });
    return { seasonId: reset.seasonId, gamesGenerated: reset.gamesGenerated };
  },
  { name: 'resetSeason' }
);

export async function resetSeason(): Promise<
  ActionResult<{ seasonId: string; gamesGenerated: number }>
> {
  return run(undefined);
}
