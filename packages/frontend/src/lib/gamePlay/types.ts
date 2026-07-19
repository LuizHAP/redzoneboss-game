/**
 * GamePlay Types — Split Context Architecture
 *
 * Single typed source of truth for the split-context rewrite of the former
 * monolithic `lib/gamePlay.tsx` (GamePlayContext). Re-homes the shared
 * display types previously exported from that file (kept verbatim, field
 * shapes unchanged, since 7 files import them for display purposes) and
 * defines the 5 update-frequency slice interfaces plus the actions
 * interface that the new context modules (Plans 04-03/04-04) and the
 * composing provider build against.
 *
 * Bucketing rationale (see 04-BASELINE.md for the render-count evidence):
 * - `GameStaticState` — set once per game (init/coin-toss/kickoff), confirmed
 *   near-zero re-render candidates.
 * - `GameLiveState` — updates every play; 04-BASELINE.md measured ~53-61
 *   renders/minute at "Fast" speed for components tied to this data.
 * - `GamePlaysState` — isolated because the play-by-play array grows every
 *   play but is consumed by a single narrow component (commentary), so it
 *   should not force re-renders of score/stats consumers.
 * - `GameUiState` — user-interaction/state-transition driven (ceremony,
 *   coin toss, kickoff, tactical prompts, speed, loading/error, AI decision
 *   maker). 04-BASELINE.md could not isolate these fields at the
 *   component level (no current component subscribes to just one), so this
 *   bucketing rests on source-level inspection of the monolith per
 *   04-CONTEXT.md's guidance.
 * - `GameActionsValue` — stable function references (useCallback), never
 *   causes re-renders on its own.
 */

import type { CoinTossResult, KickoffResult, CeremonyPhase } from '@endzone/shared/types/ceremony';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  PlayOutcome,
  OffensivePlayCall,
  DefensivePlayCall,
} from '@endzone/shared/types/simulation';

/** Simulation speed settings. */
export type SimulationSpeed = 'instant' | 'fast' | 'normal' | 'detailed';

/** Team info for display. */
export interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  standings?: {
    wins: number;
    losses: number;
    ties: number;
  };
}

/** Background game simulation (other games in the week). */
export interface BackgroundGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  homeTeamAbbr: string;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeScore: number;
  awayScore: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  quarter?: number;
  timeRemaining?: number;
  lastScoringTeam?: 'home' | 'away';
}

/** Tactical decision prompt. */
export interface TacticalPrompt {
  type: 'play_call' | 'timeout' | 'challenge' | 'two_point_decision' | 'fourth_down';
  message: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
    playCall?: OffensivePlayCall | DefensivePlayCall;
  }>;
}

/** Slice 1 — set once per game (init/coin-toss/kickoff), near-zero re-renders. */
export interface GameStaticState {
  gameId: string | null;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  userTeamId: string | null;
  backgroundGames: BackgroundGame[];
  currentWeek: number;
}

/** Slice 2 — updates every play (score, stats, last outcome). */
export interface GameLiveState {
  gameState: SimulationGameState | null;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  playerStats: PlayerGameStats[];
  lastPlayOutcome: PlayOutcome | null;
}

/** Slice 3 — the play-by-play log, isolated from score/stats consumers. */
export interface GamePlaysState {
  plays: SimulationEvent[];
}

/** Slice 4 — user interaction and state-transition driven UI state. */
export interface GameUiState {
  isPlaying: boolean;
  isPaused: boolean;
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  speed: SimulationSpeed;
  isLoading: boolean;
  error: string | null;
  ceremonyPhase: CeremonyPhase;
  coinTossResult: CoinTossResult | null;
  kickoffResult: KickoffResult | null;
  isSimulatingInstantly: boolean;
  aiDecisionMaker: boolean;
  pendingTacticalDecision?: 'punt' | 'field_goal' | 'go_for_it';
}

/** Slice 5 — stable action function references (never re-renders on their own). */
export interface GameActionsValue {
  initializeGame: (
    gameId: string,
    homeTeam: TeamInfo,
    awayTeam: TeamInfo,
    userTeamId: string | null
  ) => Promise<void>;
  handleCoinTossChoices: (choices: {
    userCall: 'heads' | 'tails' | null;
    actualResult: 'heads' | 'tails' | null;
    userWonToss: boolean;
    decision: 'receive' | 'defer';
  }) => void;
  startGame: () => void;
  proceedToKickoff: () => void;
  proceedToGamePlay: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  playNextPlay: () => void;
  setSimulationSpeed: (speed: SimulationSpeed) => void;
  submitDecision: (optionId: string) => void;
  resetGame: () => void;
  simulateInstantly: () => Promise<void>;
  toggleAiDecisionMaker: () => void;
}
