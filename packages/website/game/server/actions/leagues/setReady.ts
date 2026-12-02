'use server';

import { setReady as storeReady } from '@endzone/league/services/leagues/setReady';
import { z } from 'zod';

import { leagueRefusal } from './leagueRefusal';
import type { ReadySet } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';
import { leagueCloseDeps } from '@game/server/league/leagueWeekClose';
import { sendLeagueWeekClosed } from '@game/server/league/sendLeagueWeekClosed';

const run = playerAction(
  z.object({
    groupId: z.uuid(),
    week: z.number().int().min(1).max(30),
    ready: z.boolean(),
    confirmPlay: z.boolean().optional(),
  }),
  async (player, input): Promise<ReadySet> => {
    const result = await storeReady(
      getDatabase(),
      { userId: player.userId, ...input, confirmPlay: input.confirmPlay === true },
      leagueCloseDeps()
    );
    if (result.status === 'refused') throw leagueRefusal(result.reason);
    if (result.status === 'needs_confirmation') {
      return { needsConfirmation: true, againstHuman: result.againstHuman };
    }
    captureServerEvent(player, 'league_ready_set', {
      group_id: result.groupId,
      week: input.week,
      ready: result.ready,
      game_played: result.gamePlayed,
    });
    if (result.closed !== null) sendLeagueWeekClosed(player, result.groupId, result.closed.closes);
    return { ready: result.ready, closed: result.closed !== null };
  },
  { name: 'setReady', allowDismissed: true, allowBusy: true }
);

export async function setReady(input: {
  groupId: string;
  week: number;
  ready: boolean;
  confirmPlay?: boolean;
}): Promise<ActionResult<ReadySet>> {
  return run(input);
}
