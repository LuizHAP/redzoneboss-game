import 'server-only';

import { getStatLeaders } from '@endzone/league/services/statLeaders/getStatLeaders';
import type { LeaderCategory } from '@endzone/shared/types/playerPage';

import type { StatLeadersRead } from './types';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

export async function getLeaders(
  player: TeamPlayer,
  category: LeaderCategory
): Promise<StatLeadersRead | null> {
  return getStatLeaders(getDatabase(), {
    seasonId: player.career.seasonId,
    teamId: player.teamId,
    category,
  });
}
