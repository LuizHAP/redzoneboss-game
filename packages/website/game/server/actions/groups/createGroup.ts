'use server';

import { createGroup as storeGroup } from '@endzone/league/services/groups/createGroup';
import { cleanGroupName } from '@endzone/shared/utils/groupName';
import { z } from 'zod';

import { groupRefusal } from './groupRefusal';
import type { CreatedGroup } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';

const run = playerAction(
  z.object({
    name: z.string().refine((name) => cleanGroupName(name) !== null, GROUP_TEXTS.invalidName),
  }),
  async (player, input): Promise<CreatedGroup> => {
    if (!player.usernameChosen) throw groupRefusal('username_not_chosen');
    const result = await storeGroup(getDatabase(), { userId: player.userId, name: input.name });
    if (result.status === 'refused') throw groupRefusal(result.reason);
    captureServerEvent(player, 'group_created', {
      group_id: result.group.id,
      groups_of_account: result.groupsOfAccount,
    });
    return { ...result.group, groupsOfAccount: result.groupsOfAccount };
  },
  { name: 'createGroup', allowDismissed: true, allowBusy: true }
);

export async function createGroup(input: { name: string }): Promise<ActionResult<CreatedGroup>> {
  return run(input);
}
