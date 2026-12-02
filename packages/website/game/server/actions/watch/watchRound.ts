'use server';

import { openWatchRound } from '@endzone/league/services/watchGame/openWatchRound';
import type { WatchedRound } from '@endzone/league/services/watchGame/types';
import { createGameSchema } from '@endzone/shared/schemas';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { joinedAt } from './joinedAt';
import { watchGuard } from './watchGuard';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { outOfThePlayoffs } from '@game/server/analytics/outOfThePlayoffs';
import { sendSeasonTransition } from '@game/server/analytics/sendSeasonTransition';
import { getDatabase } from '@game/server/db/database';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

const watchRoundInput = z.object({ week: createGameSchema.shape.week });

export type WatchRoundAnswer = { kind: 'round'; round: WatchedRound } | { kind: 'seasonComplete' };

const run = playerAction(
  watchRoundInput,
  async (player, { week }): Promise<WatchRoundAnswer> => {
    const team = await watchGuard(player, week);
    const { seasonId } = team.career;
    const opened = await openWatchRound(
      getDatabase(),
      { seasonId, week, teamId: team.teamId },
      liveGameFacade().weekGamePlayer
    );
    if (opened.advance !== null) {
      captureServerEvent(team, 'week_advanced', {
        week: opened.advance.currentWeek,
        via: 'watch',
        playoff: true,
        out_of_playoffs: await outOfThePlayoffs(seasonId, team.teamId),
      });
      // The week already moved on: a failed analytics read must not turn that into an error.
      await sendSeasonTransition(team, seasonId, opened.advance.transition).catch(
        (error: unknown) => console.error('[analytics] season transition not sent:', error)
      );
    }
    if (opened.kind === 'teamPlays') {
      throw new ActionRefusal('not_allowed', 'Your team plays this round');
    }
    if (opened.kind === 'seasonComplete') return { kind: 'seasonComplete' };
    const { round } = opened;
    captureServerEvent(team, 'playoff_watch_opened', {
      view: 'round',
      playoff_round: round.playoffRound,
      game_id: null,
      joined: joinedAt(round),
    });
    return { kind: 'round', round };
  },
  { name: 'watchRound', refreshes: false, soloOnly: true }
);

export async function watchRound(
  input: z.input<typeof watchRoundInput>
): Promise<ActionResult<WatchRoundAnswer>> {
  return run(input);
}
