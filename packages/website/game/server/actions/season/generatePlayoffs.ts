'use server';

import { createPlayoffService } from '@endzone/league/services/season/createPlayoffService';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { getDatabase } from '@game/server/db/database';

const generatePlayoffsInput = z.object({ seasonId: z.string().min(1) });

const run = playerAction(
  generatePlayoffsInput,
  async (player, { seasonId }) => {
    if (!developmentToolsEnabled(player.admin)) {
      throw new ActionRefusal('not_allowed', 'Generating the playoffs is a development tool');
    }
    if (player.career?.seasonId !== seasonId) {
      throw new ActionRefusal('not_allowed', 'That season is not your career');
    }
    const bracket = await createPlayoffService(getDatabase()).generatePlayoffBracket(seasonId);
    return { playoffGamesGenerated: bracket.playoffGamesGenerated };
  },
  { name: 'generatePlayoffs', soloOnly: true }
);

export async function generatePlayoffs(
  input: z.input<typeof generatePlayoffsInput>
): Promise<ActionResult<{ playoffGamesGenerated: number }>> {
  return run(input);
}
