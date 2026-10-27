import type { Database } from '@endzone/database/types';

import { DrizzlePlayerRepository } from '../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../services/backgroundGameSimulation/backgroundGameSimulationFacade';
import type { WeekGamePlayer } from '../services/backgroundGameSimulation/decideWeekGames/types';
import { PlayExecutionService } from '../services/backgroundGameSimulation/playExecutionService';

// The week player the site hands to the advance, over the test database.
export function weekPlayerForTest(db: Database): WeekGamePlayer {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  ).weekGamePlayer;
}
