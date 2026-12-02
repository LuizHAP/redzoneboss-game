import 'server-only';

import { teams } from '@endzone/database/schema/teams';
import { LEAGUE_DEFAULT_DEADLINE_MINUTES } from '@endzone/shared/constants/leagues';
import type { LeagueClubOption } from '@endzone/shared/types/leagues';
import { formatDeadlineTime } from '@endzone/shared/utils/deadlineTime';
import { redirect } from 'next/navigation';

import { teamFullName } from '@game/lib/teamNames/teamNames';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export interface LeagueCreatePage {
  clubs: LeagueClubOption[];
  defaultTime: string;
  username: string;
}

export async function getLeagueCreatePage(player: VerifiedPlayer): Promise<LeagueCreatePage> {
  if (!player.usernameChosen) {
    redirect(loginWithReturnUrl(gamePaths.leagueNew, gamePaths.username));
  }
  const rows = await getDatabase()
    .select({ id: teams.id, name: teams.name, city: teams.city })
    .from(teams)
    .orderBy(teams.city, teams.name);
  return {
    clubs: rows.map((team) => ({ teamId: team.id, name: teamFullName(team) })),
    defaultTime: formatDeadlineTime(LEAGUE_DEFAULT_DEADLINE_MINUTES),
    username: player.username,
  };
}
