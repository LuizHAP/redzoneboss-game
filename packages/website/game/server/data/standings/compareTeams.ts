import 'server-only';

import { games } from '@endzone/database/schema/games';
import { teams } from '@endzone/database/schema/teams';
import { DrizzleTeamStatsRepository } from '@endzone/league/repositories/stats/drizzleTeamStatsRepository';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';
import { and, desc, eq, inArray, or } from 'drizzle-orm';

import type { TeamComparisonRead } from './types';

import { getDatabase } from '@game/server/db/database';

const HEAD_TO_HEAD_SHOWN = 10;

export async function compareTeams(
  teamId1: string,
  teamId2: string
): Promise<TeamComparisonRead | null> {
  const db = getDatabase();
  const [pair, seasonId, headToHead] = await Promise.all([
    db
      .select()
      .from(teams)
      .where(inArray(teams.id, [teamId1, teamId2])),
    resolveCurrentSeasonId(db),
    db
      .select()
      .from(games)
      .where(
        or(
          and(eq(games.homeTeamId, teamId1), eq(games.awayTeamId, teamId2)),
          and(eq(games.homeTeamId, teamId2), eq(games.awayTeamId, teamId1))
        )
      )
      .orderBy(desc(games.scheduledDate)),
  ]);
  const team1 = pair.find((team) => team.id === teamId1);
  const team2 = pair.find((team) => team.id === teamId2);
  if (team1 === undefined || team2 === undefined) {
    return null;
  }
  const statsRepository = new DrizzleTeamStatsRepository(db);
  const [team1Stats, team2Stats] =
    seasonId === null
      ? [null, null]
      : await Promise.all([
          statsRepository.findByTeamAndSeason(teamId1, seasonId),
          statsRepository.findByTeamAndSeason(teamId2, seasonId),
        ]);

  let team1Wins = 0;
  let team2Wins = 0;
  let ties = 0;
  for (const game of headToHead.filter((played) => played.status === 'completed')) {
    const winnerId =
      game.homeScore > game.awayScore
        ? game.homeTeamId
        : game.awayScore > game.homeScore
          ? game.awayTeamId
          : null;
    if (winnerId === null) {
      ties++;
    } else if (winnerId === teamId1) {
      team1Wins++;
    } else {
      team2Wins++;
    }
  }

  return {
    team1: { ...team1, stats: team1Stats },
    team2: { ...team2, stats: team2Stats },
    headToHead: { team1Wins, team2Wins, ties, games: headToHead.slice(0, HEAD_TO_HEAD_SHOWN) },
  };
}
