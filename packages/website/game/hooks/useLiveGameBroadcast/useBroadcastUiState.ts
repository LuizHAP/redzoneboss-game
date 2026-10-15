/**
 * Local UI state for the live game screen: which overlays are open, the field
 * and mute toggles, and the callbacks that open/close the pause modal.
 *
 * Deliberately separate from game state — none of this belongs in the
 * GamePlay context, it is per-screen chrome.
 */

import type { SimulationGameState } from '@endzone/shared/types/simulation';
import * as React from 'react';

import { readShowLiveField, saveShowLiveField } from './liveFieldPreference';

export interface UseBroadcastUiStateParams {
  gameState: SimulationGameState | null;
  isPlaying: boolean;
  isPaused: boolean;
  pauseGame: () => void;
  resumeGame: () => void;
  submitDecision: (optionId: string) => void;
}

export function useBroadcastUiState({
  gameState,
  isPlaying,
  isPaused,
  pauseGame,
  resumeGame,
  submitDecision,
}: UseBroadcastUiStateParams) {
  const [isMuted, setIsMuted] = React.useState(false);
  const [showGameStatus, setShowGameStatus] = React.useState(false);
  const [hasViewedStatus, setHasViewedStatus] = React.useState(false);
  const [showPauseModal, setShowPauseModal] = React.useState(false);
  const [pendingPauseModal, setPendingPauseModal] = React.useState(false);
  const [showField, setShowFieldState] = React.useState(readShowLiveField);

  const setShowField = React.useCallback((show: boolean) => {
    setShowFieldState(show);
    saveShowLiveField(show);
  }, []);

  // Detect when game is over and show status modal
  React.useEffect(() => {
    if (gameState?.phase === 'game_over' && !showGameStatus && !hasViewedStatus) {
      setShowGameStatus(true);
    }
  }, [gameState?.phase, showGameStatus, hasViewedStatus]);

  // Handle fullscreen
  const toggleFullscreen = React.useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }, []);

  // Handle pause button click - pauses game and opens modal
  const handlePauseButtonClick = React.useCallback(() => {
    if (isPlaying && !isPaused) {
      pauseGame();
      setPendingPauseModal(true);
    }
  }, [isPlaying, isPaused, pauseGame]);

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
    isMuted,
    setIsMuted,
    showGameStatus,
    setHasViewedStatus,
    showPauseModal,
    setShowPauseModal,
    pendingPauseModal,
    setPendingPauseModal,
    showField,
    setShowField,
    toggleFullscreen,
    handlePauseButtonClick,
    closePauseModal,
    resumeFromPauseModal,
    handleDecision,
  };
}
