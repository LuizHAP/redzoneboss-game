'use server';

import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { liveChange } from './liveChange';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const kickoffInput = z.object({
  gameId: z.string().min(1),
  receivingTeam: z.enum(['home', 'away']),
  snap: z.number().int().min(0).optional(),
});

type Kickoff = Awaited<ReturnType<BackgroundGameSimulationFacade['executeLiveOpeningKickoff']>>;

const run = playerAction(
  kickoffInput,
  async (player, { gameId, receivingTeam, snap }) => {
    await currentWeekGame(player, gameId);
    return liveChange(() =>
      liveGameFacade().executeLiveOpeningKickoff(gameId, receivingTeam, snap)
    );
  },
  { name: 'kickoff', refreshes: false }
);

export async function kickoff(input: z.input<typeof kickoffInput>): Promise<ActionResult<Kickoff>> {
  return run(input);
}
