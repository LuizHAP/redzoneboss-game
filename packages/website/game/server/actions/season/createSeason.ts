'use server';

import { generateSeasonSchedule } from '@endzone/league/services/scheduleGenerator/generateSeasonSchedule';
import { createSeason as createLeagueSeason } from '@endzone/league/services/season/createSeason';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(z.undefined(), async () => {
  if (!developmentToolsEnabled()) {
    throw new ActionRefusal('not_allowed', 'Starting a season is a development tool');
  }
  const db = getDatabase();
  const { season } = await createLeagueSeason(db, {
    year: new Date().getFullYear(),
    setAsCurrent: true,
  });
  await generateSeasonSchedule(db, { seasonId: season.id, startDate: new Date().toISOString() });
  return { seasonId: season.id };
});

export async function createSeason(): Promise<ActionResult<{ seasonId: string }>> {
  return run(undefined);
}
