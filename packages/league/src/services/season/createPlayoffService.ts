import type { Database } from '@endzone/database/types';

import { PlayoffService } from './playoffService';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';

export function createPlayoffService(db: Database): PlayoffService {
  return new PlayoffService(new DrizzleGameRepository(db), new DrizzleSeasonRepository(db));
}
