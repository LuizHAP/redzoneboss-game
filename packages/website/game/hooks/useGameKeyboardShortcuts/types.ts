import type { TacticalPrompt } from '@game/lib/gamePlay/types';

export interface UseGameKeyboardShortcutsParams {
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  aiDecisionMaker: boolean;
  showPauseModal: boolean;
  pendingPauseModal: boolean;
  setShowPauseModal: (open: boolean) => void;
  setPendingPauseModal: (pending: boolean) => void;
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  submitDecision: (optionId: string) => void;
  toggleFullscreen: () => void;
}

/** The subset the keydown dispatcher needs — no modal-orchestration-only flags. */
export type GameKeyDownParams = Omit<
  UseGameKeyboardShortcutsParams,
  'isLoading' | 'aiDecisionMaker' | 'pendingPauseModal'
>;
