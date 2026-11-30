/**
 * Simulation Engine Types
 *
 * This file contains all types and interfaces for the play-by-play
 * game simulation engine. The engine is decoupled from the UI and
 * can be tested independently.
 */

import { PlayType } from './game';
import type { GameInjury } from './injury';

// ============================================
// Player Attributes for Simulation
// ============================================

export interface QBAttributes {
  armStrength: number; // 1-100: Throwing power
  accuracy: number; // 1-100: Pass completion tendency
  vision: number; // 1-100: Reading defenses
  composure: number; // 1-100: Performance under pressure
  scrambling: number; // 1-100: Ability to escape pressure
  decisionMaking: number; // 1-100: Avoiding bad throws
}

export interface RBAttributes {
  speed: number; // 1-100: Breakaway ability
  power: number; // 1-100: Breaking tackles
  vision: number; // 1-100: Finding holes
  elusiveness: number; // 1-100: Juking/avoiding tackles
  catching: number; // 1-100: Pass catching ability
  passBlocking: number; // 1-100: Pass protection
}

export interface WRAttributes {
  speed: number; // 1-100: Deep threat ability
  routeRunning: number; // 1-100: Creating separation
  catching: number; // 1-100: Catching in traffic
  release: number; // 1-100: Getting off the line
  yac: number; // 1-100: Yards after catch
  jumpBall: number; // 1-100: Contested catches
}

export interface TEAttributes {
  speed: number;
  routeRunning: number;
  catching: number;
  blocking: number; // 1-100: Run blocking ability
  yac: number;
}

export interface OLAttributes {
  runBlocking: number; // 1-100: Opening holes
  passBlocking: number; // 1-100: Pass protection
  strength: number; // 1-100: Holding blocks
  awareness: number; // 1-100: Picking up blitzes
}

export interface DLAttributes {
  passRush: number; // 1-100: Getting to QB
  runStop: number; // 1-100: Stopping the run
  strength: number; // 1-100: Winning at line
  speed: number; // 1-100: Pursuit
}

export interface LBAttributes {
  tackling: number; // 1-100: Making tackles
  coverage: number; // 1-100: Coverage ability
  passRush: number; // 1-100: Blitz ability
  runStop: number; // 1-100: Stopping runs
  awareness: number; // 1-100: Reading plays
}

export interface DBAttributes {
  coverage: number; // 1-100: Man/zone coverage
  tackling: number; // 1-100: Making tackles
  ballHawk: number; // 1-100: Interception ability
  speed: number; // 1-100: Deep coverage
  press: number; // 1-100: Press coverage
}

export interface KickerAttributes {
  kickPower: number; // 1-100: Distance
  accuracy: number; // 1-100: Accuracy
  clutch: number; // 1-100: Performance under pressure
}

export interface PunterAttributes {
  kickPower: number;
  accuracy: number;
  hangTime: number; // 1-100: Ball hang time
}

export type PlayerAttributes =
  | { type: 'QB'; attributes: QBAttributes }
  | { type: 'RB'; attributes: RBAttributes }
  | { type: 'WR'; attributes: WRAttributes }
  | { type: 'TE'; attributes: TEAttributes }
  | { type: 'OL'; attributes: OLAttributes }
  | { type: 'DL'; attributes: DLAttributes }
  | { type: 'LB'; attributes: LBAttributes }
  | { type: 'DB'; attributes: DBAttributes }
  | { type: 'K'; attributes: KickerAttributes }
  | { type: 'P'; attributes: PunterAttributes };

// ============================================
// Game State Types
// ============================================

export type GamePhase =
  | 'pre_game'
  | 'coin_toss'
  | 'kickoff'
  | 'normal_play'
  | 'two_minute_warning'
  | 'halftime'
  | 'overtime'
  | 'game_over';

export type DriveResult =
  | 'touchdown'
  | 'field_goal'
  | 'punt'
  | 'turnover_downs'
  | 'interception'
  | 'fumble'
  | 'safety'
  | 'end_of_half'
  | 'end_of_game';

export interface FieldPosition {
  yardLine: number; // 1-100, where 1-50 is own territory, 51-100 is opponent
  side: 'own' | 'opponent';
}

export interface DownAndDistance {
  down: 1 | 2 | 3 | 4;
  distance: number;
  lineOfScrimmage: number; // Absolute yard line (0-100)
  firstDownMarker: number; // Yard line needed for first down
}

export interface GameClock {
  quarter: 1 | 2 | 3 | 4 | 5; // 5 = overtime
  timeRemaining: number; // Seconds remaining in quarter
  playClockRemaining: number; // Play clock (40 or 25 seconds)
  isRunning: boolean;
}

export interface GameScore {
  home: number;
  away: number;
  homeByQuarter: [number, number, number, number, number]; // Q1-Q4 + OT
  awayByQuarter: [number, number, number, number, number];
}

export interface Possession {
  teamId: string;
  isHome: boolean;
  driveNumber: number;
  drivePlays: number;
  driveYards: number;
  driveStartTime: number;
  driveStartYardLine: number;
}

// ============================================
// Play Result Types
// ============================================

export type PlayResult =
  | 'complete'
  | 'incomplete'
  | 'interception'
  | 'touchdown'
  | 'fumble'
  | 'fumble_lost'
  | 'sack'
  | 'rush'
  | 'first_down'
  | 'field_goal_good'
  | 'field_goal_miss'
  | 'field_goal_blocked'
  | 'extra_point_good'
  | 'extra_point_miss'
  | 'extra_point_blocked'
  | 'two_point_good'
  | 'two_point_miss'
  | 'punt'
  | 'touchback'
  | 'fair_catch'
  | 'return'
  | 'safety'
  | 'penalty'
  | 'kneel'
  | 'spike';

export interface PlayOutcome {
  playType: PlayType;
  result: PlayResult;
  yardsGained: number;
  isFirstDown: boolean;
  isTurnover: boolean;
  isScoring: boolean;
  scoringType?: 'touchdown' | 'field_goal' | 'safety' | 'extra_point' | 'two_point';
  scoringTeamId?: string;
  pointsScored?: number;
  primaryPlayerId?: string;
  secondaryPlayerId?: string; // For passes: the targeted receiver
  defensivePlayerId?: string; // Tackler, pass rusher on a sack, or interceptor
  description: string;
  timeElapsed: number; // Seconds elapsed during play
  /** A pass's catch point, an incomplete pass's target or an interception's spot, past the line of scrimmage */
  airYards?: number;
  runSide?: 'left' | 'middle' | 'right';
  /** The third of the field a pass is thrown to */
  passSide?: 'left' | 'middle' | 'right';
  /** Yards a takeaway or a recovered blocked kick is run back, from where the defense took the ball */
  returnYards?: number;
  /** A field goal's distance */
  kickYards?: number;
  /** The upright a missed field goal or extra point passed outside of, from the kicker's side */
  missSide?: 'left' | 'right';
  penalties?: PenaltyOutcome[];
  // Team visual information for UI
  offenseTeamId?: string;
  offenseTeamAbbreviation?: string;
  offenseTeamPrimaryColor?: string;
  offenseTeamSecondaryColor?: string;
  offenseTeamLogoUrl?: string;
}

export interface PenaltyOutcome {
  penaltyType: PenaltyType;
  teamId: string;
  playerId?: string;
  yards: number;
  enforced: boolean;
  declined: boolean;
  offsetting: boolean;
  description: string;
}

export type PenaltyType =
  | 'false_start'
  | 'offsides'
  | 'holding'
  | 'pass_interference'
  | 'delay_of_game'
  | 'illegal_formation'
  | 'illegal_motion'
  | 'facemask'
  | 'roughing_the_passer'
  | 'unnecessary_roughness'
  | 'illegal_contact'
  | 'encroachment'
  | 'neutral_zone_infraction'
  | 'unsportsmanlike_conduct';

// ============================================
// Play Call Types
// ============================================

export type OffensivePlayCall = (
  | { type: 'run'; direction: 'left' | 'middle' | 'right'; runner?: string }
  | { type: 'pass'; depth: 'short' | 'medium' | 'deep'; primaryTarget?: string }
  | { type: 'play_action'; depth: 'short' | 'medium' | 'deep' }
  | { type: 'screen'; direction: 'left' | 'right'; target: 'rb' | 'wr' }
  | { type: 'draw'; runner?: string }
  | { type: 'qb_sneak' }
  | { type: 'kneel' }
  | { type: 'spike' }
  | { type: 'punt' }
  | { type: 'field_goal' }
  | { type: 'extra_point' }
  | { type: 'two_point' }
) & {
  /** Called in a hurry-up offense: the next snap comes as soon as the play is over. */
  hurryUp?: boolean;
  /** Out of timeouts with the half about to run out: the offense snaps again even faster. */
  racesTheClock?: boolean;
};

export type DefensivePlayCall =
  | { type: 'man_coverage'; blitz: boolean }
  | { type: 'zone_coverage'; zone: 'cover2' | 'cover3' | 'cover4' }
  | { type: 'blitz'; rushers: number }
  | { type: 'goal_line' }
  | { type: 'prevent' }
  | { type: 'punt_return' }
  | { type: 'field_goal_block' }
  | { type: 'kickoff_return' };

// ============================================
// Simulation State
// ============================================

export interface SimulationGameState {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  phase: GamePhase;
  clock: GameClock;
  score: GameScore;
  possession: Possession | null;
  downAndDistance: DownAndDistance | null;
  isKickoff: boolean;
  receivingTeamId: string | null;
  homeTimeouts: number;
  awayTimeouts: number;
  homeChallenges: number;
  awayChallenges: number;
}

export interface SimulationTeamRoster {
  teamId: string;
  teamName: string;
  teamCity: string;
  teamAbbreviation: string;
  teamLogoUrl?: string;
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  players: SimulationPlayer[];
  starters: {
    offense: OffensiveStarters;
    defense: DefensiveStarters;
    specialTeams: SpecialTeamsStarters;
  };
}

export interface SimulationPlayer {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  overallRating: number;
  /** Jersey number, for the live field */
  number?: number;
  attributes: PlayerAttributes;
  fatigue: number; // 0-100, affects performance
  injury?: {
    type: string;
    severity: 'minor' | 'moderate' | 'severe';
    gamesOut: number;
  };
}

export interface OffensiveStarters {
  qb: string;
  rb1: string;
  rb2?: string;
  wr1: string;
  wr2: string;
  wr3?: string;
  te: string;
  lt: string;
  lg: string;
  c: string;
  rg: string;
  rt: string;
}

export interface DefensiveStarters {
  de1: string;
  de2: string;
  dt1: string;
  dt2?: string;
  olb1: string;
  olb2?: string;
  mlb: string;
  cb1: string;
  cb2: string;
  fs: string;
  ss: string;
}

export interface SpecialTeamsStarters {
  k: string;
  p: string;
  ls?: string;
  kr?: string;
  pr?: string;
}

// ============================================
// Game Modifiers
// ============================================

export interface GameModifiers {
  weather: WeatherCondition;
  homeFieldAdvantage: number; // 0-10 modifier
  teamMorale: {
    home: number; // 0-100
    away: number; // 0-100
  };
  crowdNoise: number; // 0-100, affects away team
}

export type WeatherCondition =
  | { type: 'clear'; temperature: number }
  | { type: 'rain'; intensity: 'light' | 'moderate' | 'heavy'; temperature: number }
  | { type: 'snow'; intensity: 'light' | 'moderate' | 'heavy'; temperature: number }
  | { type: 'wind'; speed: number; direction: 'headwind' | 'tailwind' | 'crosswind' }
  | { type: 'dome' }; // Indoor stadium

// ============================================
// Statistics Types
// ============================================

export interface PlayerGameStats {
  playerId: string;
  gameId: string;
  // Passing
  passAttempts: number;
  passCompletions: number;
  passingYards: number;
  passingTouchdowns: number;
  interceptions: number;
  sacks: number;
  // Rushing
  rushAttempts: number;
  rushingYards: number;
  rushingTouchdowns: number;
  fumbles: number;
  fumblesLost: number;
  // Receiving
  targets: number;
  receptions: number;
  receivingYards: number;
  receivingTouchdowns: number;
  // Defense
  tackles: number;
  assistedTackles: number;
  tacklesForLoss: number;
  sacksRecorded: number;
  passDeflections: number;
  interceptionsCaught: number;
  forcedFumbles: number;
  fumbleRecoveries: number;
  // Kicking
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  extraPointsMade: number;
  extraPointsAttempted: number;
  punts: number;
  puntYards: number;
}

export interface TeamSimulationStats {
  teamId: string;
  gameId: string;
  totalPlays: number;
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  passingAttempts: number;
  passingCompletions: number;
  passingTouchdowns: number;
  rushingAttempts: number;
  rushingTouchdowns: number;
  receivingTouchdowns: number;
  /** Touchdowns scored returning an interception, a fumble, a kickoff or a punt */
  returnTouchdowns: number;
  firstDowns: number;
  thirdDownAttempts: number;
  thirdDownConversions: number;
  fourthDownAttempts: number;
  fourthDownConversions: number;
  redZoneAttempts: number;
  redZoneTouchdowns: number;
  redZoneFieldGoals: number;
  turnovers: number;
  penalties: number;
  penaltyYards: number;
  timeOfPossessionSeconds: number;
  sacksAllowed: number;
  sacksRecorded: number;
  punts: number;
  fieldGoalAttempts: number;
  fieldGoalsMade: number;
  possessions: number;
}

// ============================================
// Simulation Events for Logging
// ============================================

export interface SimulationEvent {
  timestamp: number;
  gameId: string;
  quarter: number;
  time: string;
  eventType: SimulationEventType;
  description: string;
  details: Record<string, unknown>;
}

export type SimulationEventType =
  | 'game_start'
  | 'quarter_start'
  | 'quarter_end'
  | 'halftime'
  | 'play'
  | 'scoring'
  | 'turnover'
  | 'penalty'
  | 'timeout'
  | 'two_minute_warning'
  | 'challenge'
  | 'injury'
  | 'substitution'
  | 'game_end';

// ============================================
// Simulation Configuration
// ============================================

export interface SimulationConfig {
  quarterLength: number; // Minutes per quarter (default 15)
  playClockDuration: number; // Seconds for play clock (40)
  enableDetailedLogging: boolean;
  enableInjuries: boolean;
  enableWeatherEffects: boolean;
  skillWeight: number; // 0-1: How much skill matters vs randomness (0.9 = 90%)
  upsetProbability: number; // 0-1: Chance of upset outcomes (0.1 = 10%)
  simulationSpeed: 'instant' | 'fast' | 'normal' | 'detailed';
}

// ============================================
// Simulation Result
// ============================================

export interface SimulationResult {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  finalScore: GameScore;
  homeTeamStats: TeamSimulationStats;
  awayTeamStats: TeamSimulationStats;
  playerStats: PlayerGameStats[];
  plays: SimulationEvent[];
  scoringPlays: SimulationEvent[];
  duration: number; // Simulation time in ms
  config: SimulationConfig;
  injuries?: GameInjury[];
}
