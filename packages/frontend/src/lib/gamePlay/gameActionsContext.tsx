/**
 * Slice 5 — game actions.
 *
 * Update frequency: never, in practice. The 13 action functions are created
 * with `useCallback` inside `useGameEngine` and bundled into one memoized
 * object, so this slice's reference is stable for the lifetime of a game.
 *
 * Splitting actions away from state is what lets a component that only
 * dispatches (a button calling `pauseGame`, say) subscribe to zero
 * frequently-changing data and therefore stop re-rendering on every play.
 *
 * The value object reference is produced by `useGameEngine` and passed
 * straight through by `gamePlayProvider.tsx`; this module only publishes it.
 */

import { createContextFactory } from './createContextFactory';
import type { GameActionsValue } from './types';

export const [GameActionsProvider, useGameActions] =
  createContextFactory<GameActionsValue>('GameActions');
