'use server';

import { takeClub as storeSeat } from '@endzone/league/services/leagues/takeClub';
import { z } from 'zod';

import { leagueRefusal } from './leagueRefusal';
import type { TakenClub } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.object({ groupId: z.uuid(), teamId: z.string().min(1).max(64) }),
  async (player, input): Promise<TakenClub> => {
    const result = await storeSeat(getDatabase(), {
      userId: player.userId,
      groupId: input.groupId,
      teamId: input.teamId,
      admin: player.admin,
      usernameChosen: player.usernameChosen,
    });
    if (result.status === 'refused') throw leagueRefusal(result.reason);
    captureServerEvent(player, 'league_club_taken', {
      group_id: result.groupId,
      humans: result.humans,
      after_start: result.afterStart,
    });
    return { leagueStatus: result.afterStart ? 'running' : 'lobby' };
  },
  { name: 'takeClub', allowDismissed: true, allowBusy: true }
);

export async function takeClub(input: {
  groupId: string;
  teamId: string;
}): Promise<ActionResult<TakenClub>> {
  return run(input);
}
