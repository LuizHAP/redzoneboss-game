import { callGameAction } from './callGameAction';
import { isWatched } from './watchedGames';

import { playSnap } from '@game/server/actions/games/playSnap';
import { watchSnap } from '@game/server/actions/watch/watchSnap';

// A play takes the server a few milliseconds; past this the game pauses for a retry instead
// of waiting on a request that may never come back
const PLAY_TIMEOUT_MS = 15_000;

export type SnapAnswer =
  | Awaited<ReturnType<typeof playSnap>>
  | Awaited<ReturnType<typeof watchSnap>>;

export interface SnapRequest {
  gameId: string;
  playType: 'auto' | 'run' | 'pass' | 'punt' | 'field_goal';
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;
  snap: number | null;
}

/** Asks for the next snap, of a live game or of a watched one, or 'too_slow' past the timeout. */
export async function requestSnap({
  gameId,
  playType,
  tacticalDecision,
  snap,
}: SnapRequest): Promise<SnapAnswer | 'too_slow'> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<'too_slow'>((resolve) => {
    timer = setTimeout(() => resolve('too_slow'), PLAY_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      callGameAction<SnapAnswer>(() =>
        isWatched(gameId)
          ? watchSnap({ gameId, snap: snap ?? 0 })
          : playSnap({
              gameId,
              playType,
              ...(tacticalDecision === undefined ? {} : { tacticalDecision }),
              ...(snap === null ? {} : { snap }),
            })
      ),
      tooSlow,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
