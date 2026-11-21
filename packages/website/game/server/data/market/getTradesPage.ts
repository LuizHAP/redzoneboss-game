import 'server-only';

import { loadTradesPage } from '@endzone/league/services/trade/loadTradesPage';
import type { TradesPage } from '@endzone/shared/types/trade';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getTradesPage(player: TeamPlayer, partner: string | null): Promise<TradesPage> {
  return loadTradesPage(
    getDatabase(),
    { careerId: player.career.id, teamId: player.teamId, seasonId: player.career.seasonId },
    partner
  );
}
