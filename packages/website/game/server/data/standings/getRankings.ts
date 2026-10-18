import 'server-only';

import { teams } from '@endzone/database/schema/teams';
import { winPercentage } from '@endzone/league/domains/standings/winPercentage';
import { DrizzleTeamStatsRepository } from '@endzone/league/repositories/stats/drizzleTeamStatsRepository';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';
import { TeamStatsService } from '@endzone/league/services/stats/teamStatsService';

import type { RankedTeam } from './types';

import { getDatabase } from '@game/server/db/database';

export async function getRankings(): Promise<RankedTeam[]> {
  const db = getDatabase();
  const seasonId = await resolveCurrentSeasonId(db);
  if (seasonId === null) {
    return [];
  }
  const [stats, allTeams] = await Promise.all([
    new TeamStatsService(new DrizzleTeamStatsRepository(db)).getLeagueRankings(seasonId),
    db.select().from(teams),
  ]);
  const teamsById = new Map(allTeams.map((team) => [team.id, team]));
  return stats
    .flatMap((stat) => {
      const team = teamsById.get(stat.teamId);
      return team === undefined
        ? []
        : [
            {
              teamId: team.id,
              teamName: team.name,
              teamCity: team.city,
              abbreviation: team.abbreviation,
              conference: team.conference,
              division: team.division,
              primaryColor: team.primaryColor,
              secondaryColor: team.secondaryColor,
              logoUrl: team.logoUrl,
              wins: stat.wins,
              losses: stat.losses,
              ties: stat.ties,
              pointsFor: stat.pointsFor,
              pointsAgainst: stat.pointsAgainst,
              conferenceRank: stat.conferenceRank,
            },
          ];
    })
    .map(
      (team, index): RankedTeam => ({
        ...team,
        rank: index + 1,
        winPercentage: (winPercentage(team.wins, team.losses, team.ties) * 100).toFixed(1),
        pointDifferential: team.pointsFor - team.pointsAgainst,
      })
    );
}
