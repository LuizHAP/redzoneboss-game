import type { Database } from '@endzone/database/types';
import { vi } from 'vitest';

import { accountForTest } from './accountForTest';
import { DrizzlePlayerRepository } from '../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../services/backgroundGameSimulation/playExecutionService';
import { startCareer } from '../services/career/startCareer';
import { fastForwardWeek } from '../services/fastForward/fastForwardWeek/fastForwardWeek';

// A career on team-kc played through its first weeks by the fast forward, the way a season runs.
export async function playWeeksForTest(db: Database, weeks: number) {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000f1'),
    'team-kc'
  );
  const facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  for (let n = 0; n < weeks; n++) await fastForwardWeek(db, career.id, facade);
  return career;
}
