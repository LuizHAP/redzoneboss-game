import 'server-only';

import { games } from '@endzone/database/schema/games';
import { stadiums } from '@endzone/database/schema/stadiums';
import { loadGameBoxScore } from '@endzone/league/services/gameBoxScore/loadGameBoxScore';
import { and, eq } from 'drizzle-orm';

import { backgroundGameOf, teamInfoOf } from './gamePageParts';
import { awayTeams, gameTeamColumns, homeTeams } from './gameTeams';
import type { GamePage } from './types';
import { readGuidedGame } from '../guidedGame/readGuidedGame';
import { readScheduleGames } from '../schedule/readScheduleGames';

import { getDatabase } from '@game/server/db/database';
import { isTeamGame } from '@game/server/liveGame/isTeamGame';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';
import type { TeamPlayer } from '@game/server/session/types';

// The game page opens only a game of the player's team in their career, the one the Central links
// to.
export async function getGamePage(player: TeamPlayer, gameId: string): Promise<GamePage | null> {
  const db = getDatabase();
  const [row] = await db
    .select({
      game: games,
      homeTeam: gameTeamColumns(homeTeams),
      awayTeam: gameTeamColumns(awayTeams),
      stadium: { id: stadiums.id, name: stadiums.name, city: stadiums.city },
    })
    .from(games)
    .innerJoin(homeTeams, eq(homeTeams.id, games.homeTeamId))
    .innerJoin(awayTeams, eq(awayTeams.id, games.awayTeamId))
    .innerJoin(stadiums, eq(stadiums.id, games.stadiumId))
    .where(and(eq(games.id, gameId), eq(games.seasonId, player.career.seasonId)))
    .limit(1);
  if (row === undefined || !isTeamGame(row.game, player.teamId)) {
    return null;
  }
  const { game } = row;

  const [homeTeam, awayTeam, weekGames, guidedGame] = await Promise.all([
    teamInfoOf(row.homeTeam, game.seasonId),
    teamInfoOf(row.awayTeam, game.seasonId),
    readScheduleGames(and(eq(games.seasonId, game.seasonId), eq(games.week, game.week))),
    readGuidedGame(player.userId),
  ]);
  // A game the server started over is at snap 0 and opens with the coin toss.
  const saved = game.status === 'in_progress' ? await liveGameFacade().readLiveGame(gameId) : null;
  const finishedGame =
    game.status === 'completed'
      ? {
          homeScore: game.homeScore,
          awayScore: game.awayScore,
          quarter: game.quarter,
          boxScore: await loadGameBoxScore(db, game),
        }
      : null;

  return {
    homeTeam,
    awayTeam,
    stadium: row.stadium,
    userTeamId: player.teamId,
    initialization: {
      weekGames: weekGames.filter((other) => other.id !== gameId).map(backgroundGameOf),
      currentWeek: game.week,
      finishedGame,
      liveGame: saved !== null && saved.nextSnap > 0 ? saved : null,
    },
    guidedGame,
  };
}
