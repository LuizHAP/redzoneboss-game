'use server';

import { startLeague as storeStart } from '@endzone/league/services/leagues/startLeague';
import { z } from 'zod';

import { leagueRefusal } from './leagueRefusal';
import type { StartedLeague } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.object({ groupId: z.uuid() }),
  async (player, input): Promise<StartedLeague> => {
    const result = await storeStart(getDatabase(), {
      ownerId: player.userId,
      groupId: input.groupId,
    });
    if (result.status === 'refused') throw leagueRefusal(result.reason);
    captureServerEvent(player, 'league_started', {
      group_id: result.groupId,
      humans: result.humans,
    });
    return { week: 1, deadlineAt: result.deadlineAt };
  },
  { name: 'startLeague', allowDismissed: true, allowBusy: true }
);

export async function startLeague(input: {
  groupId: string;
}): Promise<ActionResult<StartedLeague>> {
  return run(input);
}
