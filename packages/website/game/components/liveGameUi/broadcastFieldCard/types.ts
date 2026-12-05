import type { CeremonyPhase, CoinTossResult } from '@endzone/shared/types/ceremony';
import type { SimulationGameState } from '@endzone/shared/types/simulation';

import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { PlayCaption, SimulationSpeed, TeamInfo } from '@game/lib/gamePlay/types';

export interface BroadcastFieldCardProps {
  gameState: SimulationGameState | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  /** The last play's replays, held by the page so the play-by-play lights the one on the field */
  sequence: HighlightSequence;
  caption: PlayCaption | null;
  ceremonyPhase: CeremonyPhase;
  /** The pre-game toss the field shows while the ceremony runs */
  coinTossResult?: CoinTossResult | null;
  controls: BroadcastControlsProps;
}

export interface PlayCaptionProps {
  caption: PlayCaption | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}

export interface BroadcastControlsProps {
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  isGameOver: boolean;
  inCeremony: boolean;
  speed: SimulationSpeed;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onSpeedChange: (speed: SimulationSpeed) => void;
  /** Absent on a watched game: playing out the rest is for the player's own games. */
  onSimulateInstantly?: () => void;
  /** Absent on a watched game: the pause menu is for the player's own games. */
  onOpenMenu?: () => void;
  /** Keeps the next snap waiting while the coach replays the last play */
  onHoldForReplay?: (ms: number) => void;
}
