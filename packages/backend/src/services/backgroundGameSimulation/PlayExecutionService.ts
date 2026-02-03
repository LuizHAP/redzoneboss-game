/**
 * Play Execution Service - Handles play-by-play execution for background games
 */

import { executePassPlay } from './playExecution/passPlays';
import { executeRunPlay } from './playExecution/runPlays';
import { executePunt, executeFieldGoal, executeKickoff } from './playExecution/specialTeamsPlays';
import type { PlayResult, BackgroundGameWorker } from './types';

import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';

export type PlayCall = 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff';

export class PlayExecutionService {
  constructor(_playerRepo: IPlayerRepository) {}

  executePlay(state: BackgroundGameWorker, playCall: PlayCall): PlayResult {
    switch (playCall) {
      case 'run':
        return executeRunPlay(state);
      case 'pass':
        return executePassPlay(state);
      case 'punt':
        return executePunt(state);
      case 'field_goal':
        return executeFieldGoal(state);
      case 'kickoff':
        return executeKickoff(state);
      default:
        return this.executeDefaultPlay(state);
    }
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

  private executeDefaultPlay(state: BackgroundGameWorker): PlayResult {
    const teamAbbr =
      state.possession === 'home'
        ? state.homeTeamAbbreviation || 'Home'
        : state.awayTeamAbbreviation || 'Away';
    const y = Math.floor(Math.random() * 5) + 1;
    return {
      yards: y,
      result: 'run',
      points: 0,
      description: `${teamAbbr} runs for ${y} yards.`,
      timeElapsed: Math.floor(Math.random() * 20) + 15,
    };
  }
}
