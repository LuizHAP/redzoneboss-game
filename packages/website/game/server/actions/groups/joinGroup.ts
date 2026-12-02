'use server';

import { joinGroup as joinStoredGroup } from '@endzone/league/services/groups/joinGroup';
import { z } from 'zod';

import { groupRefusal } from './groupRefusal';
import type { JoinedGroup } from './types';
import { leagueRefusal } from '../leagues/leagueRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.object({ code: z.string().max(32), via: z.enum(['code', 'link']) }),
  async (player, input): Promise<JoinedGroup> => {
    if (!player.usernameChosen) throw groupRefusal('username_not_chosen');
    const result = await joinStoredGroup(getDatabase(), {
      userId: player.userId,
      code: input.code,
    });
    if (result.status === 'locked') throw groupRefusal('locked', result.minutes);
    if (result.status === 'refused') {
      throw result.reason === 'already_in_league'
        ? leagueRefusal('already_in_league')
        : groupRefusal(result.reason);
    }
    if (result.status === 'joined') {
      captureServerEvent(player, 'group_joined', {
        group_id: result.groupId,
        via: input.via,
        member_count: result.memberCount,
        ...(result.league === true ? { league: true } : {}),
      });
    }
    return {
      groupId: result.groupId,
      memberCount: result.memberCount,
      alreadyMember: result.status === 'already_member',
    };
  },
  { name: 'joinGroup', allowDismissed: true, allowBusy: true }
);

export async function joinGroup(input: {
  code: string;
  via: 'code' | 'link';
}): Promise<ActionResult<JoinedGroup>> {
  return run(input);
}
