/**
 * Ceremony Types
 *
 * Types for pre-game ceremonies including coin toss and kickoff.
 * Used by both frontend components and game state management.
 */

/**
 * Pre-game ceremony phase
 */
export type CeremonyPhase = 'none' | 'coin_toss' | 'kickoff_pending' | 'kickoff_result';

/**
 * Coin toss decision options
 */
export type CoinTossDecision = 'receive' | 'defer';

/**
 * Result of the coin toss ceremony
 */
export interface CoinTossResult {
  /** ID of the team that won the coin toss */
  winningTeamId: string;
  /** Whether the home team won the toss */
  homeWins: boolean;
  /** The decision made by the winning team */
  decision: CoinTossDecision;
  /** ID of the team that will receive the opening kickoff */
  receivingTeamId: string;
  /** ID of the team that will kick off */
  kickingTeamId: string;
}

/**
 * Result of the opening kickoff
 */
export interface KickoffResult {
  /** ID of the team that kicked the ball */
  kickingTeamId: string;
  /** ID of the team that received the ball */
  receivingTeamId: string;
  /** Distance of the kick in yards (from 35-yard line) */
  kickDistance: number;
  /** Yard line where the ball was caught (0 = end zone, negative = deep in end zone) */
  ballCaughtAt: number;
  /** Yards gained on the return */
  returnYards: number;
  /** Starting yard line for the receiving team's offense */
  startingYardLine: number;
  /** Whether the kick resulted in a touchback */
  isTouchback: boolean;
}

/**
 * Animation phase for coin toss display
 */
export type CoinTossAnimationPhase = 'intro' | 'flipping' | 'result';

/**
 * Coin side for animation
 */
export type CoinSide = 'heads' | 'tails';

/**
 * Animation phase for kickoff display
 */
export type KickoffAnimationPhase = 'kick' | 'return' | 'done';
