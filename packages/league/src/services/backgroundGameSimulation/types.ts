import type { KickoffResult } from '@endzone/engine/kickoff/kickoff';
import type { OvertimeState, OvertimeConfig } from '@endzone/engine/overtime/overtime';
import type { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { GameInjury, InjuryName } from '@endzone/shared/types/injury';
import type { PlayPath } from '@endzone/shared/types/playPath';
import type { PlaySketch } from '@endzone/shared/types/playSketch';
import type { PlayHighlight } from '@endzone/shared/utils/playHighlight';

import type { SnapSink } from './snapSink/types';
import type { AggressivenessLevel, GameLevelsView } from '../teamAggressiveness/types';

export interface PlayResult {
  yards: number;
  result: string;
  points: number;
  playerId?: string;
  receiverId?: string;
  defensivePlayerId?: string;
  description: string;
  timeElapsed: number;
  /**
   * Own-relative line of scrimmage (0 = own goal, 100 = opponent goal) at which
   * the *receiving* team should start after a change of possession that
   * repositions the ball on the field (currently punts). When set, the state
   * machine hands the ball over at this spot instead of leaving it where the
   * kicking team stood. [GR-ENGINE-0]
   */
  nextYardLine?: number;
  /** A punt's distance and its return, for the replay */
  kickYards?: number;
  returnYards?: number;
  /** A punt's engine flags, for the field's drawing; never persisted */
  punt?: { isTouchback: boolean; isFairCatch: boolean; isReturnTouchdown: boolean };
  /**
   * The raw shared-engine outcome for a skill play (run/pass and variants).
   * Present only when the play was resolved through the shared `playGenerator`.
   * [GR-ENGINE-0] The live/background state machine consumes this so down,
   * distance, turnovers, touchdowns and field position all transition through
   * the SAME shared `GameState` functions MatchEngine uses. Never persisted.
   */
  sharedOutcome?: import('@endzone/shared/types/simulation').PlayOutcome;
}

export interface BackgroundGameWorker {
  gameId: string;
  intervalId: NodeJS.Timeout | null;
  rng: RandomGenerator;
  homeTeamId: string;
  awayTeamId: string;
  seasonId: string;
  week: number;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  down: number;
  distance: number;
  yardLine: number;
  possession: 'home' | 'away';
  /**
   * Which team receives the 2nd-half kickoff (the team that KICKED the opening
   * kickoff). Set when the opening kickoff is executed. [GR-ENGINE-0]
   */
  secondHalfReceiver?: 'home' | 'away';
  /** Timeouts each team has left in the half; a worker without them has all of them */
  homeTimeouts?: number;
  awayTimeouts?: number;
  /** Whether the last play left the clock running into the next snap */
  clockRunning?: boolean;
  isCompleted: boolean;
  playCount: number;
  lastUpdate: Date;
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
  lastScoringTimestamp?: Date;
  /** The game's latest highlight, for the week's scoreboard */
  lastHighlight?: GameHighlight;
  /** Plays the worker runs on its own while a live play is resolved: tries, kickoffs */
  followUps?: FollowUpPlayView[];
  homeQB?: string;
  awayQB?: string;
  homeRBs?: string[];
  awayRBs?: string[];
  homeWRs?: string[];
  awayWRs?: string[];
  // Shared simulation engine ([GR-ENGINE-0]): full rosters + play generator so
  // the live/background worker resolves plays identically to MatchEngine.
  sharedHomeRoster?: import('@endzone/shared/types/simulation').SimulationTeamRoster;
  sharedAwayRoster?: import('@endzone/shared/types/simulation').SimulationTeamRoster;
  sharedPlayGen?: import('@endzone/engine/playGenerator/playGenerator').PlayGeneratorInstance;
  sharedModifiers?: import('@endzone/shared/types/simulation').GameModifiers;
  /** The tuning numbers the game started with, read once and kept for all of its plays */
  calibration?: import('@endzone/shared/types/calibration').Calibration;
  playersWithStats: Set<string>;
  homeStats: TeamGameStats;
  awayStats: TeamGameStats;
  homeTeamAbbreviation?: string;
  awayTeamAbbreviation?: string;
  homeByQuarter?: number[];
  awayByQuarter?: number[];
  playerNames?: Map<string, string>;
  playerOVRs?: Map<string, number>;
  // Overtime tracking
  isOvertime: boolean;
  // A playoff game: overtime periods go on until someone scores.
  isPostseason: boolean;
  overtimeNumber: number;
  homeTeamHasPossessedInOT: boolean;
  awayTeamHasPossessedInOT: boolean;
  // Proper overtime state tracking (uses NFL overtime rules module)
  overtimeState?: OvertimeState | undefined;
  overtimeConfig?: OvertimeConfig | undefined;
  /** Collects the request's writes, so they reach the database together or not at all */
  sink?: SnapSink;
  /** Chosen by an admin's scenario run; absent means the game's own seed */
  seedVariation?: number;
  /** The levels a coach fixed, by side; a side without one follows the score */
  coachLevels?: { home?: AggressivenessLevel | undefined; away?: AggressivenessLevel | undefined };
  /** Plays every call without a level, as before levels existed */
  aggressivenessOff?: boolean;
  /** Quarters before the game ends; absent means the four of a real game */
  regulationQuarters?: number;
  /** A career game draws injuries; a base-season game never does */
  drawInjuries?: boolean;
  injuries?: GameInjury[];
  /** The lineup the game kicked off with, to tell a starter's injury from a backup's */
  startingIds?: string[];
  /** An injury changed the rosters, so the saved copy is written again */
  rostersChanged?: boolean;
}

export interface TeamGameStats {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  turnovers: number;
  firstDowns: number;
  thirdDownConversions: number;
  thirdDownAttempts: number;
  penalties: number;
  penaltyYards: number;
  timeOfPossessionSeconds: number;
  possessions: number;
}

export interface BackgroundGameStatus {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamAbbreviation?: string;
  awayTeamAbbreviation?: string;
  homeTeamRecord?: string;
  awayTeamRecord?: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: GameHighlight;
}

export type SimulationSpeed = 'instant' | 'fast' | 'normal' | 'slow';

export type PlayType = 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff' | 'extra_point';

export type Possession = 'home' | 'away';

/** A kickoff the worker resolved, from the kicking team's side to the receiving team's. */
export interface LiveKickoff extends KickoffResult {
  kickingTeam: 'home' | 'away';
  receivingTeam: 'home' | 'away';
  description: string;
  highlight: PlayHighlight | null;
  /** In the kicking team's yard lines */
  path: PlayPath;
  sketch: PlaySketch | null;
}

/** A highlight with the team that made it and when, as the week's scoreboard shows it. */
export interface GameHighlight extends PlayHighlight {
  team: 'home' | 'away';
  quarter: number;
  time: string;
}

/** A player hurt in a live game, as the response names him */
export interface LiveInjuryView {
  playerId: string;
  playerName: string;
  side: 'home' | 'away';
  teamId: string;
  position: string;
  injury: InjuryName;
  weeks: number | null;
  starter: boolean;
}

/** A live play as the endpoint returns it: the situation before the snap and what happened. */
export interface LivePlayView {
  quarter: number;
  time: string;
  down: number;
  distance: number;
  yardLine: number;
  offense: 'home' | 'away';
  /** The offense's level at the snap; a replayed play keeps none */
  aggressiveness?: AggressivenessLevel;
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
  /** The ball's path, for the field's replay */
  path: PlayPath | null;
  /** The 22 players and the ball for the field to draw; null for plays it does not draw */
  sketch: PlaySketch | null;
  playerName?: string;
  teamAbbreviation?: string;
  /** Drawn on this play or on the kickoff that followed it */
  injuries: LiveInjuryView[];
}

/** A play the worker ran right after a live play: the try after a touchdown, a kickoff. */
export interface FollowUpPlayView {
  playType: string;
  result: string;
  description: string;
  /** The team that ran the play, and the one its points go to */
  team: 'home' | 'away';
  points: number;
  scoringTeam?: 'home' | 'away';
  highlight: PlayHighlight | null;
  /** The quarter it happened in: a kickoff that opens a half follows a snap of the quarter before */
  quarter: number;
  path: PlayPath | null;
  sketch: PlaySketch | null;
}

/** A live game's situation as the live play endpoint returns it. */
export interface LiveGameStateView {
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  down: number;
  distance: number;
  yardLine: number;
  possession: 'home' | 'away';
  fieldPosition?: string;
  isCompleted: boolean;
  homeTimeouts: number;
  awayTimeouts: number;
  homeByQuarter: number[];
  awayByQuarter: number[];
  aggressiveness: GameLevelsView;
}

/** A live game as a reopened page reads it: where it stands, its plays and the week around it. */
export interface LiveGameRead {
  gameState: LiveGameStateView;
  nextDown: {
    down: number;
    distance: number;
    yardLine: number;
    possession: 'home' | 'away';
    fieldPosition: string;
  };
  plays: import('@endzone/database/schema/schema').Play[];
  week: import('./weekScoreboard').WeekScoreboardGame[];
  nextSnap: number;
  injuries: Array<LiveInjuryView & { afterPlay: number }>;
}
