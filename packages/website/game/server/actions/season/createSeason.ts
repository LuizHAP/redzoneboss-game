'use server';

import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { developmentToolsEnabled } from '@game/lib/developmentTools';

// A career begins with its season, so there is none to start: the tool answers the career's.
const run = playerAction(
  z.undefined(),
  async (player) => {
    if (!developmentToolsEnabled(player.admin)) {
      throw new ActionRefusal('not_allowed', 'Starting a season is a development tool');
    }
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    return { seasonId: player.career.seasonId };
  },
  { name: 'createSeason', soloOnly: true }
);

export async function createSeason(): Promise<ActionResult<{ seasonId: string }>> {
  return run(undefined);
}
