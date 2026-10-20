import 'server-only';

import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';

import { getDatabase } from '@game/server/db/database';

export function liveGameFacade(): BackgroundGameSimulationFacade {
  const db = getDatabase();
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}
