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

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type { CoinTossResult, KickoffResult, CeremonyPhase } from '@endzone/shared/types/ceremony';
import type { PlayPath } from '@endzone/shared/types/playPath';
import type { PlaySketch } from '@endzone/shared/types/playSketch';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  PlayOutcome,
  OffensivePlayCall,
  DefensivePlayCall,
} from '@endzone/shared/types/simulation';
import type { PlayHighlight } from '@endzone/shared/utils/playHighlight';

import type { SavedLiveGame } from './readLiveGame';
import type { RoutineReplay } from './replayTypes';

import type { TeamMarkTeam } from '@game/components/team/teamMark/types';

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

/** A play as the live play endpoint sends it: the situation before the snap and what happened. */
export interface LivePlay {
  quarter: number;
  time: string;
  down: number;
  distance: number;
  yardLine: number;
  offense: 'home' | 'away';
  playType: string;
  result: string;
  yardsGained: number;
  description: string;
  points: number;
  isFirstDown: boolean;
  isTurnover: boolean;
  isSack: boolean;
  scoringTeam?: 'home' | 'away';
  highlight: PlayHighlight | null;
  /** The ball's path, in the offense's own yard lines */
  path?: PlayPath | null;
  /** The 22 players and the ball as the server laid the snap out; null for plays the field does not draw */
  sketch?: PlaySketch | null;
  playerName?: string;
  teamAbbreviation?: string;
  /** Drawn on this play or on the kickoff that followed it */
  injuries?: LiveInjury[];
}

/** A player hurt in a live game, as the server names him */
export interface LiveInjury {
  playerId: string;
  playerName: string;
  side: 'home' | 'away';
  position: string;
  injury: string;
  weeks: number | null;
}

/** A play the server ran right after a live play: the try after a touchdown, a kickoff. */
export interface LiveFollowUpPlay {
  playType: string;
  result: string;
  description: string;
  team: 'home' | 'away';
  points: number;
  scoringTeam?: 'home' | 'away';
  highlight: PlayHighlight | null;
  /** The quarter it ran in, which a kickoff opening a half doesn't share with the snap before */
  quarter?: number;
  /** In the yard lines of the team that ran it */
  path?: PlayPath | null;
  sketch?: PlaySketch | null;
}

/**
 * A play the field replays: the play's path, when it has one, and who made it; a routine play,
 * quickly with its badge; the end of a quarter, which the field shows between plays; or the end
 * of the game, which stays.
 */
export interface FieldHighlight extends Omit<PlayHighlight, 'kind'> {
  kind: PlayHighlight['kind'] | 'end_of_quarter' | 'final' | 'routine';
  quarter: number;
  offenseIsHome: boolean;
  teamIsHome: boolean;
  /** The offense's yard line before the snap (0 its goal line, 100 the other) and the gain */
  path?: PlayPath;
  /** The snap's players, drawn instead of the ball-only replay */
  sketch?: PlaySketch;
  /** The snap's or the follow-up's real play type */
  playType?: string;
  /** A try or a kickoff the worker ran after the snap: never kept for Replay */
  followUp?: true;
  /** The quarterback went down behind the line: the replay stars the spot */
  isSack?: boolean;
  /** A field goal that ties the game or takes the lead in its last two minutes, or in overtime */
  decisive?: DecisiveKick;
  /** The score right after the play */
  score?: Score;
  /** The play's line of scrimmage and first down, in the offense's yard lines; none on a kick */
  snap?: SnapLines;
  /** A play with no highlight: its badge, and an extra point's kick */
  routine?: RoutineReplay;
  /** The play under the field: none for a quarter's end */
  caption?: PlayCaption;
}

/** The play the caption under the field reads, as the server wrote it */
export interface PlayCaption {
  description: string;
  offense: 'home' | 'away';
}

export interface SnapLines {
  lineOfScrimmage: number;
  firstDownMarker: number | null;
}

export interface Score {
  home: number;
  away: number;
}

/** A decisive kick, and the clock when it ended the game. */
export interface DecisiveKick {
  endedGameAt?: string;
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
  homeTeam: TeamMarkTeam;
  awayTeam: TeamMarkTeam;
  homeScore: number;
  awayScore: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  quarter?: number;
  timeRemaining?: number;
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: PlayHighlight & { team: 'home' | 'away'; quarter: number; time: string };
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

/** A team's box score as the server stored it when the game ended. */
export interface FinishedGameBoxScoreTeam {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  turnovers: number;
  firstDowns: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  possessions: number;
  punts: number;
}

/** A game already over when its page opened. */
export interface FinishedGame {
  homeScore: number;
  awayScore: number;
  quarter: number;
  boxScore: { home: FinishedGameBoxScoreTeam; away: FinishedGameBoxScoreTeam } | null;
}

/** Slice 1 — set once per game (init/coin-toss/kickoff), near-zero re-renders. */
export interface GameStaticState {
  gameId: string | null;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  userTeamId: string | null;
  backgroundGames: BackgroundGame[];
  currentWeek: number;
  /** The game was already over when its page opened: the page only shows its result */
  openedFinished: boolean;
}

/** Slice 2 — updates every play (score, stats, last outcome). */
export interface GameLiveState {
  gameState: SimulationGameState | null;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  playerStats: PlayerGameStats[];
  lastPlayOutcome: PlayOutcome | null;
  /** The last play's highlights, replayed on the field one after the other */
  fieldHighlights: FieldHighlight[];
  /** Each team's level as the server last said, null until it has */
  aggressiveness: GameLevelsView | null;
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
  /** Why the last play could not be run; the game is paused until the user retries */
  playError: string | null;
  ceremonyPhase: CeremonyPhase;
  coinTossResult: CoinTossResult | null;
  kickoffResult: KickoffResult | null;
  isSimulatingInstantly: boolean;
  aiDecisionMaker: boolean;
  pendingTacticalDecision?: 'punt' | 'field_goal' | 'go_for_it';
}

/** A held start waits paused after the kickoff, with no snap asked for, until resumeGame. */
export interface GamePlayStart {
  held?: boolean;
}

/** Slice 5 — stable action function references (never re-renders on their own). */
export interface GameActionsValue {
  initializeGame: (
    gameId: string,
    homeTeam: TeamInfo,
    awayTeam: TeamInfo,
    userTeamId: string | null,
    initialization: GameInitialization
  ) => Promise<void>;
  handleCoinTossChoices: (choices: {
    userCall: 'heads' | 'tails' | null;
    actualResult: 'heads' | 'tails' | null;
    userWonToss: boolean;
    decision: 'receive' | 'defer';
  }) => void;
  startGame: () => void;
  proceedToKickoff: () => void;
  proceedToGamePlay: (options?: GamePlayStart) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  playNextPlay: () => void;
  setSimulationSpeed: (speed: SimulationSpeed) => void;
  submitDecision: (optionId: string) => void;
  resetGame: () => void;
  simulateInstantly: () => Promise<void>;
  toggleAiDecisionMaker: () => void;
  /** Keeps the next snap waiting while the coach replays the last play */
  holdForReplay: (ms: number) => void;
  applyAggressiveness: (levels: GameLevelsView) => void;
  /** The next snap number the server expects, null before the game has one */
  heldSnap: () => number | null;
}

/** What the game page read on the server for the engine to start the game from. */
export interface GameInitialization {
  weekGames: BackgroundGame[];
  currentWeek: number;
  finishedGame: FinishedGame | null;
  liveGame: SavedLiveGame | null;
}
