import type { Database } from '@endzone/database/types';

import { PlayoffService } from './playoffService';

export function createPlayoffService(db: Database): PlayoffService {
  return new PlayoffService(db);
}
