'use server';

import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { liveChange } from './liveChange';

import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const playSnapInput = z.object({
  gameId: z.string().min(1),
  // The server calls the play by down, distance and score on `auto`.
  playType: z.enum([
    'run',
    'pass',
    'punt',
    'field_goal',
    'kickoff',
    'extra_point',
    'two_point_conversion',
    'kneel',
    'spike',
    'auto',
  ]),
  tacticalDecision: z.enum(['punt', 'field_goal', 'go_for_it']).optional(),
  snap: z.number().int().min(0).optional(),
});

type PlayedSnap = Awaited<ReturnType<BackgroundGameSimulationFacade['executeLivePlay']>>;

const run = playerAction(
  playSnapInput,
  async (player, { gameId, playType, tacticalDecision, snap }) => {
    await currentWeekGame(player, gameId);
    return liveChange(() =>
      liveGameFacade().executeLivePlay(gameId, playType, tacticalDecision, snap)
    );
  },
  { name: 'playSnap', refreshes: false }
);

export async function playSnap(
  input: z.input<typeof playSnapInput>
): Promise<ActionResult<PlayedSnap>> {
  return run(input);
}
