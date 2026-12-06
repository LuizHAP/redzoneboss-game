/**
 * Keyboard shortcuts + pause-modal orchestration for the live game screen.
 * Key mapping lives in ./gameKeyDownHandler.ts; this hook owns the two effects
 * deciding when the pause modal may actually open.
 */

import * as React from 'react';

import { createGameKeyDownHandler } from './gameKeyDownHandler';
import type { UseGameKeyboardShortcutsParams } from './types';

export type { UseGameKeyboardShortcutsParams } from './types';

export function useGameKeyboardShortcuts(params: UseGameKeyboardShortcutsParams): void {
  const {
    isPaused,
    isLoading,
    isAwaitingDecision,
    aiDecisionMaker,
    showPauseModal,
    pendingPauseModal,
    setShowPauseModal,
    setPendingPauseModal,
    openPauseMenu,
  } = params;

  // Wait for current play to finish before showing pause modal
  React.useEffect(() => {
    if (pendingPauseModal && isPaused && !isLoading) {
      // Safe to show modal now - game is paused and no play executing
      setShowPauseModal(true);
      setPendingPauseModal(false);
    }
  }, [pendingPauseModal, isPaused, isLoading, setShowPauseModal, setPendingPauseModal]);

  // Auto-open pause modal when tactical decision is needed
  React.useEffect(() => {
    // Don't auto-open if AI decision maker is active
    if (isAwaitingDecision && !showPauseModal && !pendingPauseModal && !aiDecisionMaker) {
      openPauseMenu('fourth_down');
    }
  }, [isAwaitingDecision, showPauseModal, pendingPauseModal, aiDecisionMaker, openPauseMenu]);

  // Keyboard shortcuts. The handler reads params through a ref so the listener
  // subscribes once instead of re-binding on every play (the original inline
  // effect re-bound constantly); each keypress still sees current state.
  const paramsRef = React.useRef(params);
  React.useEffect(() => {
    paramsRef.current = params;
  });

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => createGameKeyDownHandler(paramsRef.current)(e);

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
