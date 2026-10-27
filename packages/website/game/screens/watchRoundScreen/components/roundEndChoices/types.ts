import type { PlayoffRound } from '@endzone/shared/types/season';

export interface RoundEndChoicesProps {
  playoffRound: PlayoffRound;
  /** False on the 1 seed's bye: its own game comes next. */
  outOfThePlayoffs: boolean;
  onWatchNext: () => void;
  onSimulateRest: () => void;
  onBack: () => void;
  isSimulating: boolean;
  isOpeningNext: boolean;
  /** Simulating the rest stopped half-way; its retry goes on from there. */
  stopped: boolean;
  progress: string;
}
