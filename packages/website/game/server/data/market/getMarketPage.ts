import 'server-only';

import { loadMarketPage } from '@endzone/league/services/market/loadMarketPage';
import type { MarketFilters, MarketPage } from '@endzone/shared/types/market';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getMarketPage(player: TeamPlayer, filters: MarketFilters): Promise<MarketPage> {
  return loadMarketPage(
    getDatabase(),
    { careerId: player.career.id, teamId: player.teamId, seasonId: player.career.seasonId },
    filters
  );
}
