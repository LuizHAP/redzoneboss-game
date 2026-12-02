'use server';

import { MAX_PLAYERS_PER_SIDE } from '@endzone/league/domains/trade/tradeThresholds/tradeThresholds';
import { proposeTrade as sendTrade } from '@endzone/league/services/trade/proposeTrade';
import type { TradeResult } from '@endzone/shared/types/trade';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const side = z.array(z.string().min(1)).max(MAX_PLAYERS_PER_SIDE);

const proposeTradeInput = z.object({ teamId: z.string().min(1), give: side, receive: side });

const run = playerAction(
  proposeTradeInput,
  async (player, request) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const result = await sendTrade(
      getDatabase(),
      {
        careerId: player.career.id,
        teamId: player.career.teamId,
        seasonId: player.career.seasonId,
      },
      request
    );
    const refused = !result.accepted && result.reason === 'refused';
    captureServerEvent({ ...player, teamId: player.career.teamId }, 'trade_proposed', {
      result: result.accepted ? 'accepted' : refused ? 'refused' : 'invalid',
      reason: result.accepted || result.reason === 'refused' ? null : result.reason,
      gap: !result.accepted && result.reason === 'refused' ? result.gap : null,
      players_given: request.give.length,
      players_received: request.receive.length,
    });
    return result;
  },
  { name: 'proposeTrade', soloOnly: true }
);

export async function proposeTrade(
  input: z.input<typeof proposeTradeInput>
): Promise<ActionResult<TradeResult>> {
  return run(input);
}
