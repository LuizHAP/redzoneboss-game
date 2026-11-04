import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { getDatabase } from '@endzone/league/testing/testDatabase';

type Facade = BackgroundGameSimulationFacade;

let instance: Facade | null = null;
let instanceDatabase: ReturnType<typeof getDatabase> = null;

// The facade keeps the database it was made with; tests open a new one per file.
function facade(): Facade {
  const db = getDatabase();
  if (db === null) {
    throw new Error('Database not initialized');
  }
  if (instance === null || instanceDatabase !== db) {
    instance = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );
    instanceDatabase = db;
  }
  return instance;
}

export const backgroundGameSimulation = {
  getInstance: facade,
  executeLivePlay: (...args: Parameters<Facade['executeLivePlay']>) =>
    facade().executeLivePlay(...args),
  finishLiveGame: (...args: Parameters<Facade['finishLiveGame']>) =>
    facade().finishLiveGame(...args),
  executeLiveOpeningKickoff: (...args: Parameters<Facade['executeLiveOpeningKickoff']>) =>
    facade().executeLiveOpeningKickoff(...args),
  readLiveGame: (...args: Parameters<Facade['readLiveGame']>) => facade().readLiveGame(...args),
};
