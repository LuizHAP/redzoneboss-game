'use server';

import { openInjuredPlayerIds } from '@endzone/league/repositories/injury/injuryRows';
import { createRosterService } from '@endzone/league/services/roster/createRosterService';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { teamPlayerRow } from './teamPlayerRow';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const setPlayerStatusInput = z.object({
  playerId: z.string().min(1),
  status: z.enum(['active', 'inactive', 'injured_reserve', 'practice_squad']),
});

const run = playerAction(
  setPlayerStatusInput,
  async (player, { playerId, status }) => {
    const row = await teamPlayerRow(player, playerId);
    const injured = (await openInjuredPlayerIds(getDatabase(), player.career!.id)).has(playerId);
    await createRosterService(getDatabase(), { careerId: player.career!.id }).updatePlayerStatus(
      row.id,
      row.teamId ?? '',
      status
    );
    captureServerEvent(player, 'roster_status_changed', {
      status,
      position: row.position,
      injured,
    });
    return { playerId, status };
  },
  { name: 'setPlayerStatus' }
);

export async function setPlayerStatus(
  input: z.input<typeof setPlayerStatusInput>
): Promise<ActionResult<{ playerId: string; status: string }>> {
  return run(input);
}
