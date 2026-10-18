import 'server-only';

import { games } from '@endzone/database/schema/games';
import { stadiums } from '@endzone/database/schema/stadiums';
import { asc, eq, type SQL } from 'drizzle-orm';

import type { ScheduleGame } from './types';
import { awayTeams, gameTeamColumns, homeTeams } from '../games/gameTeams';
import { toTeamSummary } from '../league/teamSummary';

import { getDatabase } from '@game/server/db/database';

export async function readScheduleGames(where: SQL | undefined): Promise<ScheduleGame[]> {
  const rows = await getDatabase()
    .select({
      game: {
        id: games.id,
        homeTeamId: games.homeTeamId,
        awayTeamId: games.awayTeamId,
        stadiumId: games.stadiumId,
        seasonId: games.seasonId,
        scheduledDate: games.scheduledDate,
        week: games.week,
        status: games.status,
        homeScore: games.homeScore,
        awayScore: games.awayScore,
        quarter: games.quarter,
        timeRemaining: games.timeRemaining,
      },
      homeTeam: gameTeamColumns(homeTeams),
      awayTeam: gameTeamColumns(awayTeams),
      stadium: { id: stadiums.id, name: stadiums.name, city: stadiums.city },
    })
    .from(games)
    .innerJoin(homeTeams, eq(homeTeams.id, games.homeTeamId))
    .innerJoin(awayTeams, eq(awayTeams.id, games.awayTeamId))
    .innerJoin(stadiums, eq(stadiums.id, games.stadiumId))
    .where(where)
    .orderBy(asc(games.week), asc(games.scheduledDate));
  return rows.map(({ game, homeTeam, awayTeam, stadium }) => ({
    ...game,
    homeTeam: toTeamSummary(homeTeam),
    awayTeam: toTeamSummary(awayTeam),
    stadium,
  }));
}
