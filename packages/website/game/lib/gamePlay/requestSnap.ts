import { callGameAction } from './callGameAction';
import { isWatched } from './watchedGames';

import {
  noteGameFinished,
  notePlayActivity,
} from '@game/lib/analytics/playSession/playSessionStore';
import { askDemoSnap } from '@game/lib/demoGame/askDemoSnap';
import { isDemoGame } from '@game/lib/demoGame/demoGames';
import { playSnap } from '@game/server/actions/games/playSnap';
import { watchSnap } from '@game/server/actions/watch/watchSnap';

// A play takes the server a few milliseconds; past this the game pauses for a retry instead
// of waiting on a request that may never come back
const PLAY_TIMEOUT_MS = 15_000;

export type SnapAnswer =
  | Awaited<ReturnType<typeof playSnap>>
  | Awaited<ReturnType<typeof watchSnap>>
  | Awaited<ReturnType<typeof askDemoSnap>>;

export interface SnapRequest {
  gameId: string;
  playType: 'auto' | 'run' | 'pass' | 'punt' | 'field_goal';
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;
  snap: number | null;
}

// A live game playing in a visible tab keeps the visit going, as input would.
function noteSnapAnswer(gameId: string, answer: SnapAnswer, watched: boolean): void {
  if (document.visibilityState === 'visible') notePlayActivity();
  if (watched) return;
  const own = answer as Awaited<ReturnType<typeof playSnap>>;
  if (own.ok && own.data.gameState.isCompleted) noteGameFinished(gameId);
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
  const watched = isWatched(gameId);
  const demo = isDemoGame(gameId);
  try {
    const answer = await Promise.race([
      callGameAction<SnapAnswer>(() =>
        demo
          ? askDemoSnap({ gameId, playType, tacticalDecision, snap })
          : watched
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
    if (answer !== 'too_slow' && !demo) noteSnapAnswer(gameId, answer, watched);
    return answer;
  } finally {
    clearTimeout(timer);
  }
}
