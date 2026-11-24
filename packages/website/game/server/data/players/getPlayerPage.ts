import 'server-only';

import { loadPlayerPage } from '@endzone/league/services/playerPage/loadPlayerPage';
import type { PlayerPage } from '@endzone/shared/types/playerPage';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export function getPlayerPage(player: TeamPlayer, playerId: string): Promise<PlayerPage | null> {
  return loadPlayerPage(getDatabase(), playerId, player.career.seasonId);
}
