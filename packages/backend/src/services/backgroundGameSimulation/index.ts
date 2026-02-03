// Export existing modules
export * from './types';
export * from './simulationControl';
export * from './teamStatsTracker';
export * from './playerStatsTracker';
export * from './databaseOperations';

// Export new services
export { GameStateService } from './GameStateService';
export { PlayExecutionService } from './PlayExecutionService';
export { WorkerOrchestrationService } from './WorkerOrchestrationService';
export { TimeManagementService } from './TimeManagementService';

// Export the main backgroundGameSimulation singleton (for backward compatibility)
export { backgroundGameSimulation } from '../backgroundGameSimulation';
