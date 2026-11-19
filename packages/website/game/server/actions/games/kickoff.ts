'use server';

import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { draftClosedGuard } from './draftClosedGuard';
import { liveChange } from './liveChange';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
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
    const game = await currentWeekGame(player, gameId);
    await draftClosedGuard(game.seasonId);
    const kicked = await liveChange(() =>
      liveGameFacade().executeLiveOpeningKickoff(gameId, receivingTeam, snap)
    );
    if (!kicked.replayed) {
      captureServerEvent(player, 'game_started', { game_id: game.id, week: game.week });
    }
    return kicked;
  },
  { name: 'kickoff', refreshes: false }
);

export async function kickoff(input: z.input<typeof kickoffInput>): Promise<ActionResult<Kickoff>> {
  return run(input);
}
