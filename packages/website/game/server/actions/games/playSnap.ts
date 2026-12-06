'use server';

import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { currentWeekGame } from './currentWeekGame';
import { liveChange } from './liveChange';
import { sendGameFinished } from './sendGameFinished';
import { sendPlayerInjuries } from './sendPlayerInjuries';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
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

type PlayedSnap = Omit<
  Awaited<ReturnType<BackgroundGameSimulationFacade['executeLivePlay']>>,
  'firstOfGame'
>;

const run = playerAction(
  playSnapInput,
  async (player, { gameId, playType, tacticalDecision, snap }) => {
    const game = await currentWeekGame(player, gameId);
    const { firstOfGame, ...played } = await liveChange(() =>
      liveGameFacade().executeLivePlay(gameId, playType, tacticalDecision, snap)
    );
    if (!played.replayed) {
      captureServerEvent(player, 'play_called', {
        game_id: game.id,
        week: game.week,
        play_type: played.play.playType,
        first_of_game: firstOfGame,
        ...(played.play.aggressiveness !== undefined && {
          aggressiveness: played.play.aggressiveness,
        }),
      });
    }
    if (!played.replayed) sendPlayerInjuries(player, played.play.injuries);
    if (played.gameState.isCompleted && !played.replayed) {
      sendGameFinished(player, game, played.gameState, 'snap');
    }
    return played;
  },
  { name: 'playSnap', refreshes: false }
);

export async function playSnap(
  input: z.input<typeof playSnapInput>
): Promise<ActionResult<PlayedSnap>> {
  return run(input);
}
