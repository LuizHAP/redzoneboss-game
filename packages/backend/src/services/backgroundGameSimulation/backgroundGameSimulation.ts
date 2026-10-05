import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { GameStateService } from './gameStateService';
import { LiveGameService } from './liveGameService';
import { PlayExecutionService } from './playExecutionService';
import { WorkerOrchestrationService } from './workerOrchestrationService';

import { getDatabase } from '@/db/connection';
import { DrizzleGameRepository } from '@/repositories/game/drizzleGameRepository';
import { DrizzlePlayerRepository } from '@/repositories/player/drizzlePlayerRepository';

// Export existing modules
export * from './types';
export * from './simulationControl';
export * from './teamStatsTracker';

// Export new services (replacing old monolithic backgroundGameSimulation)
export { GameStateService } from './gameStateService';
export { LiveGameService } from './liveGameService';
export { PlayExecutionService } from './playExecutionService';
export { WorkerOrchestrationService } from './workerOrchestrationService';
export { TimeManagementService } from './timeManagementService';

// Export facade for backward compatibility
export { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';

/**
 * Singleton instance of BackgroundGameSimulationFacade
 * Provides backward compatibility with the old monolithic backgroundGameSimulation
 *
 * Usage:
 * import { backgroundGameSimulation } from '@/services/backgroundGameSimulation/backgroundGameSimulation';
 * await backgroundGameSimulation.startWeekSimulation(...);
 */
class BackgroundGameSimulationProxy {
  private _instance: BackgroundGameSimulationFacade | null = null;

  private getInstance(): BackgroundGameSimulationFacade {
    if (this._instance === null) {
      const db = getDatabase();
      if (db === undefined || db === null) {
        throw new Error('Database not initialized');
      }

      const gameRepo = new DrizzleGameRepository(db);
      const playerRepo = new DrizzlePlayerRepository(db);

      const gameStateService = new GameStateService(gameRepo);
      const liveGameService = new LiveGameService(gameRepo);
      const playExecutionService = new PlayExecutionService(playerRepo);
      const workerOrchestrationService = new WorkerOrchestrationService(
        gameRepo,
        gameStateService,
        playExecutionService
      );

      this._instance = new BackgroundGameSimulationFacade(
        playExecutionService,
        workerOrchestrationService,
        liveGameService
      );

      // CRITICAL: Set the play callback so background games actually execute plays
      workerOrchestrationService.setPlayCallback(async (gameId: string) => {
        const instance = this._instance;
        if (instance !== null) {
          await instance.executeBackgroundPlay(gameId);
        }
      });
    }

    return this._instance;
  }

  async startWeekSimulation(
    week: number,
    seasonId: string,
    excludeGameId: string,
    speed?: import('./types').SimulationSpeed
  ): Promise<void> {
    return this.getInstance().startWeekSimulation(week, seasonId, excludeGameId, speed);
  }

  async stopWeekSimulation(week: number): Promise<void> {
    return this.getInstance().stopWeekSimulation(week);
  }

  pauseWeekSimulation(week: number): void {
    this.getInstance().pauseWeekSimulation(week);
  }

  resumeWeekSimulation(week: number, speed?: import('./types').SimulationSpeed): void {
    this.getInstance().resumeWeekSimulation(week, speed);
  }

  async accelerateWeekSimulation(week: number, seasonId: string): Promise<void> {
    return this.getInstance().accelerateWeekSimulation(week, seasonId);
  }

  async getSimulationStatus(week: number): Promise<import('./types').BackgroundGameStatus[]> {
    return this.getInstance().getSimulationStatus(week);
  }

  async simulateGameInstant(gameId: string): Promise<{
    finalScore: { home: number; away: number };
    playsGenerated: number;
  }> {
    return this.getInstance().simulateGameInstant(gameId);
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
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
  ): Promise<{
    play: {
      quarter: number;
      time: string;
      down: number;
      distance: number;
      yardLine: number;
      playType: string;
      result: string;
      yardsGained: number;
      description: string;
      points: number;
    };
    gameState: {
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
    };
    nextDown: {
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
    };
  }> {
    return this.getInstance().executeLivePlay(gameId, playType, tacticalDecision);
  }

  async executeLiveOpeningKickoff(
    gameId: string,
    receivingTeam: 'home' | 'away'
  ): ReturnType<BackgroundGameSimulationFacade['executeLiveOpeningKickoff']> {
    return this.getInstance().executeLiveOpeningKickoff(gameId, receivingTeam);
  }

  async stopAll(): Promise<void> {
    return this.getInstance().stopAll();
  }
}

export const backgroundGameSimulation = new BackgroundGameSimulationProxy();
