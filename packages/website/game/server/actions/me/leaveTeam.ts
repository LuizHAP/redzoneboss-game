'use server';

import { endCareer } from '@endzone/league/services/career/endCareer';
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
      throw new ActionRefusal('not_allowed', 'Changing team is a development tool');
    }
    if (player.career !== null) {
      await endCareer(getDatabase(), player.career.id);
    }
    return null;
  },
  { name: 'leaveTeam' }
);

export async function leaveTeam(): Promise<ActionResult<null>> {
  return run(undefined);
}
