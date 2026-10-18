/**
 * Play Execution Service - Handles play-by-play execution for background games
 * Uses NFL-realistic play logic from nflPlayLogic module
 */

import type { IPlayerRepository } from '@endzone/league/repositories/player/iPlayerRepository';
import type { OffensivePlayCall } from '@endzone/shared/types/simulation';

import { executeNFLPlay } from './playExecution/nflPlayLogic';
import {
  isSkillPlay,
  resolveSkillPlayViaSharedEngine,
  resolveFieldGoalViaSharedEngine,
} from './playExecution/sharedEnginePlay';
import type { PlayResult, BackgroundGameWorker } from './types';

export type PlayCall =
  | 'run'
  | 'pass'
  | 'punt'
  | 'field_goal'
  | 'kickoff'
  | 'screen'
  | 'draw'
  | 'play_action'
  | 'qb_sneak'
  | 'kneel'
  | 'spike';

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
    playCall: PlayCall,
    call?: OffensivePlayCall
  ): PlayResult {
    // [GR-ENGINE-0] Resolve skill plays and field goals through the shared
    // engine so live and background games match MatchEngine. Falls back to the
    // legacy path when the worker has no shared rosters wired yet.
    if (isSkillPlay(playCall)) {
      const shared = resolveSkillPlayViaSharedEngine(state, playCall, call);
      if (shared) return shared;
    } else if (playCall === 'field_goal') {
      const fg = resolveFieldGoalViaSharedEngine(state);
      if (fg) return fg;
    }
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
