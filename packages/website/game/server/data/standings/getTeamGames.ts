import 'server-only';

import { games, plays } from '@endzone/database/schema/games';
import { and, count, eq, or } from 'drizzle-orm';

import type { TeamGame } from './types';
import { awayTeams, homeTeams } from '../games/gameTeams';

import { getDatabase } from '@game/server/db/database';

function markColumns(table: typeof homeTeams | typeof awayTeams) {
  return {
    city: table.city,
    name: table.name,
    abbreviation: table.abbreviation,
    primaryColor: table.primaryColor,
    secondaryColor: table.secondaryColor,
    logoUrl: table.logoUrl,
  };
}

export async function getTeamGames(seasonId: string, teamId: string): Promise<TeamGame[]> {
  const db = getDatabase();
  const ofTeam = and(
    eq(games.seasonId, seasonId),
    or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
  );
  const [teamGames, playCounts] = await Promise.all([
    db
      .select({
        id: games.id,
        week: games.week,
        status: games.status,
        homeTeamId: games.homeTeamId,
        homeScore: games.homeScore,
        awayScore: games.awayScore,
        homeTeamName: homeTeams.name,
        awayTeamName: awayTeams.name,
        homeTeamAbbr: homeTeams.abbreviation,
        awayTeamAbbr: awayTeams.abbreviation,
        homeTeamMark: markColumns(homeTeams),
        awayTeamMark: markColumns(awayTeams),
      })
      .from(games)
      .innerJoin(homeTeams, eq(homeTeams.id, games.homeTeamId))
      .innerJoin(awayTeams, eq(awayTeams.id, games.awayTeamId))
      .where(ofTeam)
      .orderBy(games.week),
    db
      .select({ gameId: plays.gameId, playCount: count() })
      .from(plays)
      .innerJoin(games, eq(games.id, plays.gameId))
      .where(ofTeam)
      .groupBy(plays.gameId),
  ]);
  const playCountOf = new Map(playCounts.map((row) => [row.gameId, row.playCount]));
  return teamGames.map((game) => {
    const isHomeGame = game.homeTeamId === teamId;
    return {
      id: game.id,
      week: game.week,
      status: game.status,
      isHomeGame,
      opponentName: isHomeGame ? game.awayTeamName : game.homeTeamName,
      opponentAbbr: isHomeGame ? game.awayTeamAbbr : game.homeTeamAbbr,
      opponent: isHomeGame ? game.awayTeamMark : game.homeTeamMark,
      teamScore: isHomeGame ? game.homeScore : game.awayScore,
      opponentScore: isHomeGame ? game.awayScore : game.homeScore,
      playCount: playCountOf.get(game.id) ?? 0,
    };
  });
}
