import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';

import { getDatabase } from '@/db/connection';

// Export existing modules
export * from './types';
export * from './teamStatsTracker';

// Export new services (replacing old monolithic backgroundGameSimulation)
export { PlayExecutionService } from './playExecutionService';

// Export facade for backward compatibility
export { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';

/**
 * Singleton instance of BackgroundGameSimulationFacade
 * Provides backward compatibility with the old monolithic backgroundGameSimulation
 *
 * Usage:
 * import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
 * await backgroundGameSimulation.executeLivePlay(...);
 */
class BackgroundGameSimulationProxy {
  private _instance: BackgroundGameSimulationFacade | null = null;

  private getInstance(): BackgroundGameSimulationFacade {
    if (this._instance === null) {
      const db = getDatabase();
      if (db === undefined || db === null) {
        throw new Error('Database not initialized');
      }

      const playExecutionService = new PlayExecutionService(new DrizzlePlayerRepository(db));
      this._instance = new BackgroundGameSimulationFacade(playExecutionService);
    }

    return this._instance;
  }

  async executeLivePlay(
    gameId: string,
    playType:
      | 'run'
      | 'pass'
      | 'punt'
      | 'field_goal'
      | 'kickoff'
      | 'extra_point'
      | 'two_point_conversion'
      | 'kneel'
      | 'spike'
      | 'auto',
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it',
    snap?: number
  ): ReturnType<BackgroundGameSimulationFacade['executeLivePlay']> {
    return this.getInstance().executeLivePlay(gameId, playType, tacticalDecision, snap);
  }

  async finishLiveGame(
    gameId: string
  ): ReturnType<BackgroundGameSimulationFacade['finishLiveGame']> {
    return this.getInstance().finishLiveGame(gameId);
  }

  async executeLiveOpeningKickoff(
    gameId: string,
    receivingTeam: 'home' | 'away',
    snap?: number
  ): ReturnType<BackgroundGameSimulationFacade['executeLiveOpeningKickoff']> {
    return this.getInstance().executeLiveOpeningKickoff(gameId, receivingTeam, snap);
  }

  async readLiveGame(gameId: string): ReturnType<BackgroundGameSimulationFacade['readLiveGame']> {
    return this.getInstance().readLiveGame(gameId);
  }
}

export const backgroundGameSimulation = new BackgroundGameSimulationProxy();
