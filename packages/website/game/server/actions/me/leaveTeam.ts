'use server';

import { endCareer } from '@endzone/league/services/career/endCareer';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.undefined(),
  async (player) => {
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
