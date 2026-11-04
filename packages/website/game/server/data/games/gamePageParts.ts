import 'server-only';

import { DrizzleTeamStatsRepository } from '@endzone/league/repositories/stats/drizzleTeamStatsRepository';

import type { ScheduleGame } from '../schedule/types';
import type { GameRecordTeam } from '../standings/types';

import type { TeamMarkTeam } from '@game/components/team/teamMark/types';
import type { BackgroundGame, TeamInfo } from '@game/lib/gamePlay/types';
import { getDatabase } from '@game/server/db/database';

function teamMarkOf(team: ScheduleGame['homeTeam']): TeamMarkTeam {
  return {
    city: team.city,
    name: team.name,
    abbreviation: team.abbreviation,
    primaryColor: team.primaryColor,
    secondaryColor: team.secondaryColor,
    logoUrl: team.logoUrl,
  };
}

export function backgroundGameOf(game: ScheduleGame): BackgroundGame {
  return {
    id: game.id,
    homeTeamId: game.homeTeamId,
    awayTeamId: game.awayTeamId,
    homeTeamName: `${game.homeTeam.city} ${game.homeTeam.name}`,
    homeTeamAbbr: game.homeTeam.abbreviation,
    awayTeamName: `${game.awayTeam.city} ${game.awayTeam.name}`,
    awayTeamAbbr: game.awayTeam.abbreviation,
    homeTeam: teamMarkOf(game.homeTeam),
    awayTeam: teamMarkOf(game.awayTeam),
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    status: game.status === 'postponed' ? 'scheduled' : game.status,
  };
}

export async function teamInfoOf(team: GameRecordTeam, seasonId: string): Promise<TeamInfo> {
  const record = await new DrizzleTeamStatsRepository(getDatabase()).findByTeamAndSeason(
    team.id,
    seasonId
  );
  return {
    id: team.id,
    name: team.name,
    city: team.city,
    abbreviation: team.abbreviation,
    primaryColor: team.primaryColor,
    secondaryColor: team.secondaryColor,
    ...(team.logoUrl === null ? {} : { logoUrl: team.logoUrl }),
    standings: {
      wins: record?.wins ?? 0,
      losses: record?.losses ?? 0,
      ties: record?.ties ?? 0,
    },
  };
}
