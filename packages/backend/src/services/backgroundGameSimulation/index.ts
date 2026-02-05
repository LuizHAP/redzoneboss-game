import { BackgroundGameSimulationFacade } from './BackgroundGameSimulationFacade';
import { GameStateService } from './GameStateService';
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
export * from './databaseOperations';

// Export new services (replacing old monolithic backgroundGameSimulation)
export { GameStateService } from './GameStateService';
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
let _backgroundGameSimulationInstance: BackgroundGameSimulationFacade | null = null;

function getBackgroundGameSimulationInstance(): BackgroundGameSimulationFacade {
  if (_backgroundGameSimulationInstance === null) {
    const db = getDatabase();
    if (db === undefined) {
      throw new Error('Database not initialized');
    }

    const gameRepo = new DrizzleGameRepository(db);
    const playerRepo = new DrizzlePlayerRepository(db);

    const gameStateService = new GameStateService(gameRepo);
    const playExecutionService = new PlayExecutionService(playerRepo);
    const workerOrchestrationService = new WorkerOrchestrationService(
      gameRepo,
      gameStateService,
      playExecutionService
    );

    _backgroundGameSimulationInstance = new BackgroundGameSimulationFacade(
      gameStateService,
      playExecutionService,
      workerOrchestrationService
    );
  }

  return _backgroundGameSimulationInstance;
}

// Export a proxy that lazily initializes the facade
export const backgroundGameSimulation = new Proxy({} as BackgroundGameSimulationFacade, {
  get(_target, prop) {
    const instance = getBackgroundGameSimulationInstance();
    const value = (instance as never as Record<string, unknown>)[prop as string];
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  },
});
