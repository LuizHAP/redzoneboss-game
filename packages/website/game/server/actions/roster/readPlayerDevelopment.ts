'use server';

import { playerDevelopmentService } from '@endzone/league/services/playerDevelopment/playerDevelopment';
import { playerOvrAnalysis } from '@endzone/league/services/playerOverallRating/playerOvrAnalysis';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { teamPlayerRow } from './teamPlayerRow';
import type { PlayerDevelopmentRead } from './types';

const readPlayerDevelopmentInput = z.object({ playerId: z.string().min(1) });

// The one read that is an action: it depends on the player the coach opens (research D6).
const run = playerAction(
  readPlayerDevelopmentInput,
  async (player, { playerId }): Promise<PlayerDevelopmentRead> => {
    const row = await teamPlayerRow(player, playerId);
    const breakdown = playerOvrAnalysis(row);
    const development = {
      ...row,
      attributes: Object.fromEntries(
        breakdown.breakdown.map((attribute) => [attribute.attributeName, attribute.value])
      ),
    };
    const potential = playerDevelopmentService.calculatePotential(development);
    return {
      breakdown,
      predictions: playerDevelopmentService.predictDevelopment(development, 5),
      potential: {
        currentOVR: row.overallRating,
        potential,
        roomToGrow: potential.potentialCeiling - row.overallRating,
      },
    };
  },
  { name: 'readPlayerDevelopment', refreshes: false }
);

export async function readPlayerDevelopment(
  input: z.input<typeof readPlayerDevelopmentInput>
): Promise<ActionResult<PlayerDevelopmentRead>> {
  return run(input);
}
