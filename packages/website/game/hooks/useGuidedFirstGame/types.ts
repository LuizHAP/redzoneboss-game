import type { GuidedGameState } from '@endzone/database/schema/users';
import type { CeremonyPhase } from '@endzone/shared/types/ceremony';

export interface UseGuidedFirstGameParams {
  guidedGame: GuidedGameState | undefined;
  /** False on a game reopened in the middle, which opens paused and stays paused after the trail. */
  startsWithCeremony: boolean;
  ceremonyPhase: CeremonyPhase;
  isPlaying: boolean;
  isGameOver: boolean;
  openedFinished: boolean;
  resumeGame: () => void;
}

export interface GuidedFirstGame {
  holdFirstSnap: boolean;
  open: boolean;
  stepNumber: number;
  next: () => void;
  back: () => void;
  skip: () => void;
}
