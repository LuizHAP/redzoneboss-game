import 'server-only';

import { findTeamPlayerLeaders } from '@endzone/league/services/playerStatsTracker/findTeamPlayerLeaders';
import { playerStatsTrackerService } from '@endzone/league/services/playerStatsTracker/playerStatsTracker';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';

import type { StatLeader, StatLeadersRead } from './types';

import { getDatabase } from '@game/server/db/database';
import type { TeamPlayer } from '@game/server/session/types';

const LEADERS_SHOWN = 10;

export async function getLeaders(player: TeamPlayer): Promise<StatLeadersRead | null> {
  const db = getDatabase();
  const seasonId = await resolveCurrentSeasonId(db);
  if (seasonId === null) {
    return null;
  }
  // The league's query also selects each leader's team, which its type leaves out.
  const leaders = (await playerStatsTrackerService.getTopStatLeaders(
    db,
    seasonId,
    LEADERS_SHOWN
  )) as StatLeadersRead;
  const teamPlayer = await findTeamPlayerLeaders(db, seasonId, player.teamId, leaders);
  return Object.keys(teamPlayer).length === 0
    ? leaders
    : { ...leaders, userTeamPlayer: teamPlayer as Record<string, StatLeader> };
}
