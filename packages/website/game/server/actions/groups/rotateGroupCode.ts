'use server';

import { rotateGroupCode as rotateStoredCode } from '@endzone/league/services/groups/rotateGroupCode';
import { z } from 'zod';

import { groupRefusal } from './groupRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.object({ groupId: z.uuid() }),
  async (player, input): Promise<{ code: string }> => {
    const result = await rotateStoredCode(getDatabase(), {
      userId: player.userId,
      groupId: input.groupId,
    });
    if (result.status !== 'rotated') throw groupRefusal(result.status);
    return { code: result.code };
  },
  { name: 'rotateGroupCode', allowDismissed: true, allowBusy: true }
);

export async function rotateGroupCode(input: {
  groupId: string;
}): Promise<ActionResult<{ code: string }>> {
  return run(input);
}
