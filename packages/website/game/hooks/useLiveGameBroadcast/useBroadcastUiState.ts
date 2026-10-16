/**
 * Local UI state for the live game screen: which overlays are open and the
 * callbacks that open/close the pause modal.
 *
 * Deliberately separate from game state — none of this belongs in the
 * GamePlay context, it is per-screen chrome.
 */

import * as React from 'react';

export interface UseBroadcastUiStateParams {
  /** The game is over and FINAL has had its moment on the field */
  summaryReady: boolean;
  isPaused: boolean;
  resumeGame: () => void;
  submitDecision: (optionId: string) => void;
}

export function useBroadcastUiState({
  summaryReady,
  isPaused,
  resumeGame,
  submitDecision,
}: UseBroadcastUiStateParams) {
  const [showGameStatus, setShowGameStatus] = React.useState(false);
  const [hasViewedStatus, setHasViewedStatus] = React.useState(false);
  const [showPauseModal, setShowPauseModal] = React.useState(false);
  const [pendingPauseModal, setPendingPauseModal] = React.useState(false);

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
    closePauseModal,
    resumeFromPauseModal,
    handleDecision,
  };
}
