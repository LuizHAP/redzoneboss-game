/**
 * Keydown dispatcher for the live game screen.
 *
 * Extracted from useGameKeyboardShortcuts so the hook stays under the 100-line
 * limit (STYLE_GUIDE.md). Key mapping is preserved verbatim from the original
 * inline effect in liveGameBroadcast.tsx.
 */

import type { GameKeyDownParams } from './types';

export function createGameKeyDownHandler({
  isPlaying,
  isPaused,
  isAwaitingDecision,
  tacticalPrompt,
  showPauseModal,
  setShowPauseModal,
  setPendingPauseModal,
  setIsMuted,
  startGame,
  pauseGame,
  resumeGame,
  playNextPlay,
  submitDecision,
  toggleFullscreen,
}: GameKeyDownParams): (e: KeyboardEvent) => void {
  return (e: KeyboardEvent) => {
    // ESC key - Toggle pause modal
    if (e.key === 'Escape') {
      e.preventDefault();

      if (showPauseModal) {
        // Close modal and resume game automatically
        console.log('[LiveGame] ESC pressed - closing modal and resuming game');
        setShowPauseModal(false);
        setPendingPauseModal(false);
        if (isPaused) resumeGame();
      } else if (isPaused) {
        // Game is paused but modal is not open - show modal
        setPendingPauseModal(true);
      } else if (isPlaying) {
        // Game is playing - pause and show modal
        pauseGame();
        setPendingPauseModal(true);
      }

      return;
    }

    // Don't handle other keys if modal is open (unless it's for tactical decisions)
    if (showPauseModal && !isAwaitingDecision) return;

    // Quick select for tactical prompts
    if (isAwaitingDecision && tacticalPrompt) {
      const num = Number.parseInt(e.key);
      const option =
        num >= 1 && num <= tacticalPrompt.options.length
          ? tacticalPrompt.options[num - 1]
          : undefined;
      if (option !== undefined) {
        submitDecision(option.id);
        return;
      }
    }

    switch (e.key.toLowerCase()) {
      case ' ':
        e.preventDefault();
        if (!isPlaying) {
          startGame();
        } else if (isPaused) {
          resumeGame();
        } else {
          pauseGame();
        }
        break;
      case 'n':
        if (isPaused || !isPlaying) {
          playNextPlay();
        }
        break;
      case 'f':
        toggleFullscreen();
        break;
      case 'm':
        setIsMuted((prev) => !prev);
        break;
    }
  };
}
