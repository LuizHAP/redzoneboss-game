import type { Database } from '@endzone/database/types';
import type { MarketBlock } from '@endzone/shared/types/market';

import { readTeamCap, type MarketScope } from './marketContext';
import { marketWindow } from '../../domains/market/marketWindow/marketWindow';
import { readFreeAgents, readSeasonStatus } from '../../repositories/market/marketRows';

export async function loadMarketBlock(db: Database, scope: MarketScope): Promise<MarketBlock> {
  const [{ cap }, status, pool] = await Promise.all([
    readTeamCap(db, scope),
    readSeasonStatus(db, scope.seasonId),
    readFreeAgents(db, scope.careerId),
  ]);
  return { window: marketWindow(status), space: cap.space, freeAgentCount: pool.length };
}
