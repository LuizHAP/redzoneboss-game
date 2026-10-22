import 'server-only';

import { compareTeams } from './compareTeams';
import { getGames } from './getGames';
import { getRankings } from './getRankings';
import { getStandings } from './getStandings';
import { getTeamGames } from './getTeamGames';
import { getTeamStats } from './getTeamStats';
import type { StandingsTabData } from './types';
import { getPlays } from '../games/getPlays';
import { listFranchises } from '../league/listFranchises';
import { getCurrentSeason } from '../season/getCurrentSeason';
import { getLeaders } from '../stats/getLeaders';

import {
  ALL_WEEKS,
  GAMES_PER_PAGE,
  type StandingsSearch,
} from '@game/navigation/standingsSearchParams';
import type { TeamPlayer } from '@game/server/session/types';

async function gameRecordsWeek(seasonId: string, week: string): Promise<number | null> {
  if (week === ALL_WEEKS) {
    return null;
  }
  const requested = Number.parseInt(week, 10);
  return Number.isNaN(requested)
    ? ((await getCurrentSeason(seasonId))?.currentWeek ?? null)
    : requested;
}

// Only the open tab is read, as the screen fetched each tab when it was opened.
export async function readStandingsTab(
  player: TeamPlayer,
  search: StandingsSearch
): Promise<StandingsTabData> {
  const { seasonId } = player.career;
  if (search.teamId !== '') {
    const [details, games, plays] = await Promise.all([
      getTeamStats(seasonId, search.teamId),
      getTeamGames(seasonId, search.teamId),
      search.game === '' ? null : getPlays(seasonId, search.game),
    ]);
    return { team: { details, games, plays } };
  }
  switch (search.tab) {
    case 'rankings':
      return { rankings: await getRankings(seasonId) };
    case 'players':
      return { leaders: await getLeaders(player) };
    case 'games': {
      const week = await gameRecordsWeek(seasonId, search.week);
      const status = search.status === 'all' ? null : search.status;
      // Postgres refuses a negative OFFSET, and the link can carry one.
      const offset = Math.max(0, search.offset);
      const games = await getGames({ seasonId, status, week, limit: GAMES_PER_PAGE, offset });
      return { gameRecords: { games, week } };
    }
    case 'compare': {
      const [teams, result] = await Promise.all([
        listFranchises(),
        search.team1 === '' || search.team2 === ''
          ? null
          : compareTeams(seasonId, search.team1, search.team2),
      ]);
      return { comparison: { teams, result } };
    }
    case 'team-stats':
      return { team: { details: null, games: [], plays: null } };
    default:
      return { standings: await getStandings(seasonId) };
  }
}
