'use server';

import { resetSeason as resetLeagueSeason } from '@endzone/league/services/season/resetSeason';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(z.undefined(), async () => {
  if (!developmentToolsEnabled()) {
    throw new ActionRefusal('not_allowed', 'Resetting the season is a development tool');
  }
  const reset = await resetLeagueSeason(getDatabase(), {});
  return { seasonId: reset.seasonId, gamesGenerated: reset.gamesGenerated };
});

export async function resetSeason(): Promise<
  ActionResult<{ seasonId: string; gamesGenerated: number }>
> {
  return run(undefined);
}
