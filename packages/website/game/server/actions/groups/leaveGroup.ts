'use server';

import { leaveGroup as leaveStoredGroup } from '@endzone/league/services/groups/leaveGroup';
import { z } from 'zod';

import { groupRefusal } from './groupRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';
import { closeAfterDeparture } from '@game/server/league/closeAfterDeparture';

const run = playerAction(
  z.object({ groupId: z.uuid() }),
  async (player, input): Promise<{ groupDeleted: boolean }> => {
    const result = await leaveStoredGroup(getDatabase(), {
      userId: player.userId,
      groupId: input.groupId,
    });
    if (result.status === 'not_member') throw groupRefusal('not_found');
    if (!result.groupDeleted) await closeAfterDeparture(player, input.groupId);
    return { groupDeleted: result.groupDeleted };
  },
  { name: 'leaveGroup', allowDismissed: true, ungated: true }
);

export async function leaveGroup(input: {
  groupId: string;
}): Promise<ActionResult<{ groupDeleted: boolean }>> {
  return run(input);
}
