import 'server-only';

import { games } from '@endzone/database/schema/games';
import { stadiums } from '@endzone/database/schema/stadiums';
import { loadGameBoxScore } from '@endzone/league/services/gameBoxScore/loadGameBoxScore';
import { readWatchedGame } from '@endzone/league/services/watchGame/readWatchedGame';
import { and, eq } from 'drizzle-orm';

import { backgroundGameOf, teamInfoOf } from './gamePageParts';
import { awayTeams, gameTeamColumns, homeTeams } from './gameTeams';
import type { WatchGamePage } from './types';
import { readScheduleGames } from '../schedule/readScheduleGames';

import { getHub } from '@game/server/data/hub/getHub';
import { getDatabase } from '@game/server/db/database';
import { isTeamGame } from '@game/server/liveGame/isTeamGame';
import type { TeamPlayer } from '@game/server/session/types';

/**
 * One game of the round the player watches, for the live broadcast to show read-only; 'notStarted'
 * until its first play is revealed, since the broadcast opens on the plays so far.
 */
export async function getWatchGamePage(
  player: TeamPlayer,
  gameId: string
): Promise<WatchGamePage | 'notStarted' | null> {
  const db = getDatabase();
  const [[row], hub] = await Promise.all([
    db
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
      .limit(1),
    getHub(player),
  ]);
  const choices = hub?.weekCard?.playoffChoices;
  const playoffRound = row?.game.playoffRound ?? null;
  if (
    row === undefined ||
    playoffRound === null ||
    isTeamGame(row.game, player.teamId) ||
    hub?.season?.currentWeek !== row.game.week ||
    choices?.watch !== true
  ) {
    return null;
  }
  const { game } = row;
  const liveGame = game.status === 'in_progress' ? await readWatchedGame(db, gameId) : null;
  if (game.status === 'scheduled' || liveGame?.nextSnap === 0) return 'notStarted';

  const [homeTeam, awayTeam, weekGames] = await Promise.all([
    teamInfoOf(row.homeTeam, game.seasonId),
    teamInfoOf(row.awayTeam, game.seasonId),
    readScheduleGames(and(eq(games.seasonId, game.seasonId), eq(games.week, game.week))),
  ]);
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
    userTeamId: null,
    initialization: {
      weekGames: weekGames.filter((other) => other.id !== gameId).map(backgroundGameOf),
      currentWeek: game.week,
      finishedGame,
      liveGame,
    },
    playoffRound,
    totalWeeks: hub.season.totalWeeks,
    simulateRest: choices.simulateRest,
  };
}
