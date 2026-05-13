/**
 * Play Execution Service - Handles play-by-play execution for background games
 * Uses NFL-realistic play logic from nflPlayLogic module
 */

import { executeNFLPlay } from './playExecution/nflPlayLogic';
import type { PlayResult, BackgroundGameWorker } from './types';

import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';

export type PlayCall =
  | 'run'
  | 'pass'
  | 'punt'
  | 'field_goal'
  | 'kickoff'
  | 'screen'
  | 'draw'
  | 'play_action'
  | 'qb_sneak';

export class PlayExecutionService {
  constructor(_playerRepo: IPlayerRepository) {}

  /**
   * Execute a play using NFL-realistic logic
   * This delegates to nflPlayLogic.executeNFLPlay for comprehensive play execution
   */
  executePlay(
    state: BackgroundGameWorker & {
      homeQB?: string;
      awayQB?: string;
      homeRBs?: string[];
      awayRBs?: string[];
      homeWRs?: string[];
      awayWRs?: string[];
      playerNames?: Map<string, string>;
      playerOVRs?: Map<string, number>;
    },
    playCall: PlayCall
  ): PlayResult {
    // Use NFL-realistic play execution logic
    return executeNFLPlay(state, playCall, state.playerOVRs);
  }

  calculatePlayResult(playType: PlayCall): PlayResult {
    const yards = Math.floor(Math.random() * 10) + 1;
    return {
      yards,
      result: playType === 'kickoff' ? 'kickoff' : 'complete',
      points: 0,
      description: `${playType} play for ${yards} yards`,
      timeElapsed: Math.floor(Math.random() * 20) + 15,
    };
  }

  getPlayDescription(playResult: PlayResult): string {
    return playResult.description;
  }
}
