import 'server-only';

import { games, plays } from '@endzone/database/schema/games';
import { count, eq, or } from 'drizzle-orm';

import type { TeamGame } from './types';
import { awayTeams, homeTeams } from '../games/gameTeams';

import { getDatabase } from '@game/server/db/database';

// Every season's games of the team, as the Express route answered the screen, which sends no season.
export async function getTeamGames(teamId: string): Promise<TeamGame[]> {
  const db = getDatabase();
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
      })
      .from(games)
      .innerJoin(homeTeams, eq(homeTeams.id, games.homeTeamId))
      .innerJoin(awayTeams, eq(awayTeams.id, games.awayTeamId))
      .where(or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId)))
      .orderBy(games.week),
    db
      .select({ gameId: plays.gameId, playCount: count() })
      .from(plays)
      .innerJoin(games, eq(games.id, plays.gameId))
      .where(or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId)))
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
      teamScore: isHomeGame ? game.homeScore : game.awayScore,
      opponentScore: isHomeGame ? game.awayScore : game.homeScore,
      playCount: playCountOf.get(game.id) ?? 0,
    };
  });
}
