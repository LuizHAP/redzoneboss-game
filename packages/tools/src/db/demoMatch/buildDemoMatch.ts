import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { LiveRosters } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import { baseSeasonId } from '@endzone/league/services/demoGame/baseSeasonId';
import { buildDemoRosters } from '@endzone/league/services/demoGame/buildDemoRosters';
import type { DemoSide } from '@endzone/league/services/demoGame/types';
import { inArray } from 'drizzle-orm';

import type { DemoTeamEntry, DemoTeamsFile } from './types';
import { demoTeams } from '../demoLeague/demoTeams';

const HOME = 'team-kc';
const AWAY = 'team-phi';

function cityOnly(teamId: string): DemoSide {
  const team = demoTeams.find((entry) => entry.id === teamId);
  if (team === undefined) throw new Error(`No city-only name for ${teamId}`);
  return { id: team.id, name: team.city, city: team.city, abbreviation: team.abbreviation };
}

export async function buildDemoMatch(
  db: Database
): Promise<{ teams: DemoTeamsFile; rosters: LiveRosters }> {
  const rows = await db
    .select({
      id: teams.id,
      primaryColor: teams.primaryColor,
      secondaryColor: teams.secondaryColor,
    })
    .from(teams)
    .where(inArray(teams.id, [HOME, AWAY]));
  const entryOf = (side: DemoSide): DemoTeamEntry => {
    const colors = rows.find((row) => row.id === side.id);
    if (colors === undefined) throw new Error(`Team not found: ${side.id}`);
    return { ...side, primaryColor: colors.primaryColor, secondaryColor: colors.secondaryColor };
  };
  const home = cityOnly(HOME);
  const away = cityOnly(AWAY);
  const stadium = demoTeams.find((entry) => entry.id === HOME)!;

  return {
    teams: {
      homeTeam: entryOf(home),
      awayTeam: entryOf(away),
      stadium: {
        id: stadium.stadiumId,
        name: stadium.stadiumName,
        city: stadium.stadiumCity ?? home.city,
      },
    },
    rosters: await buildDemoRosters(db, await baseSeasonId(db), home, away),
  };
}
