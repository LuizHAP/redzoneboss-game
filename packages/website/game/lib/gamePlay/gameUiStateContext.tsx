/**
 * Slice 4 — UI and state-transition data.
 *
 * Update frequency: driven by user interaction and game-phase transitions
 * (pause/resume, ceremony phase, coin toss, kickoff, tactical prompts, speed
 * changes, loading/error, AI decision maker), not by individual plays.
 *
 * Per 04-CONTEXT.md, this bucketing rests on source-level inspection of the
 * monolith rather than measured render counts: 04-BASELINE.md could not
 * isolate these fields because no current component subscribes to only them.
 * Plan 04-08's decomposition is what makes that isolation real.
 *
 * The value object reference is produced and memoized by
 * `gamePlayProvider.tsx`; this module only publishes it.
 */

import { createContextFactory } from './createContextFactory';
import type { GameUiState } from './types';

export const [GameUiStateProvider, useGameUiState] =
  createContextFactory<GameUiState>('GameUiState');
