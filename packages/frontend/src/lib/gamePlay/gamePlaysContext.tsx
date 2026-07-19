/**
 * Slice 3 — the play-by-play log.
 *
 * Update frequency: every play, same cadence as the live slice, but split out
 * because the `plays` array grows unboundedly and is consumed by a single
 * narrow component (the commentary feed). Keeping it separate means appending
 * a play does not invalidate the score/stats consumers reading the live slice.
 *
 * The value object reference is produced and memoized by
 * `gamePlayProvider.tsx`; this module only publishes it.
 */

import { createContextFactory } from './createContextFactory';
import type { GamePlaysState } from './types';

export const [GamePlaysProvider, useGamePlays] = createContextFactory<GamePlaysState>('GamePlays');
