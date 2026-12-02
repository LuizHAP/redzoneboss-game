'use server';

import { switchWorld as storeSwitch } from '@endzone/league/services/leagues/switchWorld';
import { z } from 'zod';

import { leagueRefusal } from './leagueRefusal';
import type { SwitchedWorld } from './types';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { getDatabase } from '@game/server/db/database';

const run = playerAction(
  z.object({ world: z.enum(['league', 'solo']) }),
  async (player, input): Promise<SwitchedWorld> => {
    const result = await storeSwitch(getDatabase(), {
      userId: player.userId,
      world: input.world,
    });
    if (result.status === 'refused') throw leagueRefusal(result.reason);
    return { world: result.world };
  },
  { name: 'switchWorld', allowDismissed: true, allowBusy: true }
);

export async function switchWorld(input: {
  world: 'league' | 'solo';
}): Promise<ActionResult<SwitchedWorld>> {
  return run(input);
}
