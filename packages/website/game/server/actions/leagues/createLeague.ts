'use server';

import { createLeague as storeLeague } from '@endzone/league/services/leagues/createLeague';
import { isTimeZone, parseDeadlineTime } from '@endzone/shared/utils/deadlineTime';
import { cleanGroupName } from '@endzone/shared/utils/groupName';
import { z } from 'zod';

import { leagueRefusal } from './leagueRefusal';
import type { CreatedLeague } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const createLeagueInput = z.object({
  name: z
    .string()
    .refine((name) => cleanGroupName(name) !== null, leagueRefusalMessage('invalid_name')),
  deadlineTime: z
    .string()
    .refine((time) => parseDeadlineTime(time) !== null, leagueRefusalMessage('invalid_time')),
  timeZone: z.string().refine(isTimeZone, leagueRefusalMessage('invalid_time')),
  teamId: z.string().min(1).max(64),
});

const run = playerAction(
  createLeagueInput,
  async (player, input): Promise<CreatedLeague> => {
    const deadlineMinutes = parseDeadlineTime(input.deadlineTime)!;
    const result = await storeLeague(getDatabase(), {
      userId: player.userId,
      name: input.name,
      deadlineMinutes,
      timeZone: input.timeZone,
      teamId: input.teamId,
      admin: player.admin,
      usernameChosen: player.usernameChosen,
    });
    if (result.status === 'refused') throw leagueRefusal(result.reason);
    captureServerEvent(player, 'league_created', {
      group_id: result.group.id,
      deadline_hour: Math.floor(deadlineMinutes / 60),
    });
    captureServerEvent(player, 'league_club_taken', {
      group_id: result.group.id,
      humans: 1,
      after_start: false,
    });
    return { groupId: result.group.id, code: result.group.code, name: result.group.name };
  },
  { name: 'createLeague', allowDismissed: true, allowBusy: true }
);

export async function createLeague(input: {
  name: string;
  deadlineTime: string;
  timeZone: string;
  teamId: string;
}): Promise<ActionResult<CreatedLeague>> {
  return run(input);
}
