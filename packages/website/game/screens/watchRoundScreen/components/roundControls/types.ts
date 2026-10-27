import type { RoundSpeed } from '@game/hooks/useRoundClock/types';

export interface RoundControlsProps {
  paused: boolean;
  onPause: (paused: boolean) => void;
  speed: RoundSpeed;
  onSpeed: (speed: RoundSpeed) => void;
  onSkip: () => void;
  /** Absent when the team is still alive. */
  onSimulateRest: (() => void) | null;
  isSimulating: boolean;
  /** A skip or a simulation is on its way, or a simulation stopped half-way: the round may be gone. */
  locked: boolean;
  progress: string;
  complete: boolean;
}
