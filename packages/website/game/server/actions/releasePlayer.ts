'use server';

import { releasePlayer as release } from '@endzone/league/services/market/releasePlayer';
import { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import { playerAction } from './playerAction';
import type { ActionResult } from './types';

import { RELEASE_REASON_TEXT } from '@game/lib/market/releaseReasonText';
import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const releasePlayerInput = z.object({ playerId: z.string().min(1) });

const run = playerAction(
  releasePlayerInput,
  async (player, { playerId }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const result = await release(
      getDatabase(),
      {
        careerId: player.career.id,
        teamId: player.career.teamId,
        seasonId: player.career.seasonId,
      },
      playerId
    );
    if (!result.released) {
      throw new ActionRefusal(
        'release_blocked',
        RELEASE_REASON_TEXT[result.reason],
        undefined,
        result.reason
      );
    }
    captureServerEvent({ ...player, teamId: player.career.teamId }, 'player_released', {
      position: result.position,
    });
    return { spaceGained: result.spaceGained };
  },
  { name: 'releasePlayer' }
);

export async function releasePlayer(
  input: z.input<typeof releasePlayerInput>
): Promise<ActionResult<{ spaceGained: number }>> {
  return run(input);
}
