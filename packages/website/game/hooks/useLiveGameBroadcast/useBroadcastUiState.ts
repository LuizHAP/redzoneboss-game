/**
 * Local UI state for the live game screen: which overlays are open and the
 * callbacks that open/close the pause modal.
 *
 * Deliberately separate from game state — none of this belongs in the
 * GamePlay context, it is per-screen chrome.
 */

import * as React from 'react';

import { usePauseMenuOpenedEvent } from './usePauseMenuOpenedEvent';

export type PauseMenuTrigger = 'esc' | 'button' | 'fourth_down';

export interface UseBroadcastUiStateParams {
  /** The game is over and FINAL has had its moment on the field */
  summaryReady: boolean;
  isPaused: boolean;
  isPlaying: boolean;
  pauseGame: () => void;
  resumeGame: () => void;
  submitDecision: (optionId: string) => void;
}

export function useBroadcastUiState({
  summaryReady,
  isPaused,
  isPlaying,
  pauseGame,
  resumeGame,
  submitDecision,
}: UseBroadcastUiStateParams) {
  const [showGameStatus, setShowGameStatus] = React.useState(false);
  const [hasViewedStatus, setHasViewedStatus] = React.useState(false);
  const [showPauseModal, setShowPauseModal] = React.useState(false);
  const [pendingPauseModal, setPendingPauseModal] = React.useState(false);
  const menuTrigger = React.useRef<PauseMenuTrigger>('esc');

  usePauseMenuOpenedEvent(showPauseModal, menuTrigger);

  // Detect when game is over and show status modal
  React.useEffect(() => {
    if (summaryReady && !showGameStatus && !hasViewedStatus) {
      setShowGameStatus(true);
    }
  }, [summaryReady, showGameStatus, hasViewedStatus]);

  // Handle fullscreen
  const toggleFullscreen = React.useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }, []);

  const openPauseMenu = React.useCallback(
    (trigger: PauseMenuTrigger) => {
      if (trigger !== 'fourth_down' && !isPlaying && !isPaused) return;
      if (isPlaying && !isPaused) pauseGame();
      menuTrigger.current = trigger;
      setPendingPauseModal(true);
    },
    [isPlaying, isPaused, pauseGame]
  );

  const closePauseModal = React.useCallback(() => {
    setShowPauseModal(false);
    setPendingPauseModal(false);
  }, []);

  const resumeFromPauseModal = React.useCallback(() => {
    closePauseModal();
    if (isPaused) resumeGame();
  }, [closePauseModal, isPaused, resumeGame]);

  const handleDecision = React.useCallback(
    (optionId: string) => {
      submitDecision(optionId);
      setShowPauseModal(false);
    },
    [submitDecision]
  );

  return {
    showGameStatus,
    setHasViewedStatus,
    showPauseModal,
    setShowPauseModal,
    pendingPauseModal,
    setPendingPauseModal,
    toggleFullscreen,
    openPauseMenu,
    menuTrigger,
    closePauseModal,
    resumeFromPauseModal,
    handleDecision,
  };
}
