import { BackgroundGameSimulationFacade } from './BackgroundGameSimulationFacade';
import { GameStateService } from './GameStateService';
import { LiveGameService } from './LiveGameService';
import { PlayExecutionService } from './PlayExecutionService';
import { WorkerOrchestrationService } from './WorkerOrchestrationService';

import { getDatabase } from '@/db/connection';
import { DrizzleGameRepository } from '@/repositories/game/DrizzleGameRepository';
import { DrizzlePlayerRepository } from '@/repositories/player/DrizzlePlayerRepository';

// Export existing modules
export * from './types';
export * from './simulationControl';
export * from './teamStatsTracker';
export * from './playerStatsTracker';

// Export new services (replacing old monolithic backgroundGameSimulation)
export { GameStateService } from './GameStateService';
export { LiveGameService } from './LiveGameService';
export { PlayExecutionService } from './PlayExecutionService';
export { WorkerOrchestrationService } from './WorkerOrchestrationService';
export { TimeManagementService } from './TimeManagementService';

// Export facade for backward compatibility
export { BackgroundGameSimulationFacade } from './BackgroundGameSimulationFacade';

/**
 * Singleton instance of BackgroundGameSimulationFacade
 * Provides backward compatibility with the old monolithic backgroundGameSimulation
 *
 * Usage:
 * import { backgroundGameSimulation } from '@/services/backgroundGameSimulation';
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

  accelerateWeekSimulation(week: number, speed?: import('./types').SimulationSpeed): void {
    this.getInstance().accelerateWeekSimulation(week, speed);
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
      | 'spike',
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

  async stopAll(): Promise<void> {
    return this.getInstance().stopAll();
  }
}

export const backgroundGameSimulation = new BackgroundGameSimulationProxy();
