import 'server-only';

import { games } from '@endzone/database/schema/games';
import { and, desc, eq } from 'drizzle-orm';

import type { GameRecord, GameRecordsFilter } from './types';
import { awayTeams, gameTeamColumns, homeTeams } from '../games/gameTeams';

import { getDatabase } from '@game/server/db/database';

// Every season's games, as the Express route answered the screen, which sends no season.
export async function getGames({
  status,
  week,
  limit,
  offset,
}: GameRecordsFilter): Promise<GameRecord[]> {
  const rows = await getDatabase()
    .select({
      game: {
        gameId: games.id,
        homeTeamId: games.homeTeamId,
        awayTeamId: games.awayTeamId,
        homeScore: games.homeScore,
        awayScore: games.awayScore,
        week: games.week,
        scheduledDate: games.scheduledDate,
        status: games.status,
        quarter: games.quarter,
        timeRemaining: games.timeRemaining,
        seasonId: games.seasonId,
      },
      homeTeam: gameTeamColumns(homeTeams),
      awayTeam: gameTeamColumns(awayTeams),
    })
    .from(games)
    .innerJoin(homeTeams, eq(homeTeams.id, games.homeTeamId))
    .innerJoin(awayTeams, eq(awayTeams.id, games.awayTeamId))
    .where(
      and(
        status === null ? undefined : eq(games.status, status),
        week === null ? undefined : eq(games.week, week)
      )
    )
    .orderBy(desc(games.scheduledDate), desc(games.week))
    .limit(limit)
    .offset(offset);
  return rows.map(({ game, homeTeam, awayTeam }) => ({ ...game, homeTeam, awayTeam }));
}
