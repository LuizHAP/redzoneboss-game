'use server';

import { removeMember } from '@endzone/league/services/groups/removeMember';
import { z } from 'zod';

import { groupRefusal } from './groupRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';
import { closeAfterDeparture } from '@game/server/league/closeAfterDeparture';

const run = playerAction(
  z.object({ groupId: z.uuid(), memberId: z.uuid() }),
  async (player, input): Promise<{ memberCount: number }> => {
    const result = await removeMember(getDatabase(), {
      ownerId: player.userId,
      groupId: input.groupId,
      memberId: input.memberId,
    });
    if (result.status !== 'removed') throw groupRefusal(result.status);
    await closeAfterDeparture(player, input.groupId);
    return { memberCount: result.memberCount };
  },
  { name: 'removeGroupMember', allowDismissed: true, allowBusy: true }
);

export async function removeGroupMember(input: {
  groupId: string;
  memberId: string;
}): Promise<ActionResult<{ memberCount: number }>> {
  return run(input);
}
