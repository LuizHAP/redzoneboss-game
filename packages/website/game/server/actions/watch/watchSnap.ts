'use server';

import type { LivePlayView } from '@endzone/league/services/backgroundGameSimulation/types';
import { revealWatchedPlays } from '@endzone/league/services/watchGame/revealWatchedPlays';
import type { WatchedPlays } from '@endzone/league/services/watchGame/types';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { watchGameGuard } from './watchGameGuard';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const watchSnapInput = z.object({ gameId: z.string().min(1), snap: z.number().int().min(0) });

export type WatchedSnap = Omit<WatchedPlays, 'play' | 'endedNow'> & {
  play: LivePlayView;
  replayed: false;
};

// The live broadcast reads this as it reads a live snap: `snap` is the next decided play.
const run = playerAction(
  watchSnapInput,
  async (player, { gameId, snap }): Promise<WatchedSnap> => {
    const { team, game } = await watchGameGuard(player, gameId);
    const watched = await revealWatchedPlays(getDatabase(), gameId, snap);
    if (watched.kind === 'stale') {
      throw new ActionRefusal('stale_snap', 'The game moved on', watched.currentSnap);
    }
    const { play, endedNow, kind: _played, ...rest } = watched;
    if (play === null) throw new ActionRefusal('game_over', 'The game is over');
    if (endedNow) {
      captureServerEvent(team, 'playoff_watch_ended', {
        view: 'game',
        playoff_round: game.playoffRound!,
        game_id: gameId,
        ended_by: 'watched',
      });
    }
    return { ...rest, play, replayed: false };
  },
  { name: 'watchSnap', refreshes: false, soloOnly: true }
);

export async function watchSnap(
  input: z.input<typeof watchSnapInput>
): Promise<ActionResult<WatchedSnap>> {
  return run(input);
}
