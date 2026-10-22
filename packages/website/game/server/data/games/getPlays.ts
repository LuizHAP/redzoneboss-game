import 'server-only';

import { games, plays } from '@endzone/database/schema/games';
import { and, eq } from 'drizzle-orm';

import type { GamePlay } from './types';

import { getDatabase } from '@game/server/db/database';

// Only a game of the season asked for, so another career's game reads as no plays.
export async function getPlays(seasonId: string, gameId: string): Promise<GamePlay[]> {
  return (
    getDatabase()
      .select({
        id: plays.id,
        gameId: plays.gameId,
        quarter: plays.quarter,
        time: plays.time,
        down: plays.down,
        distance: plays.distance,
        yardLine: plays.yardLine,
        playType: plays.playType,
        result: plays.result,
        yardsGained: plays.yardsGained,
        description: plays.description,
        teamId: plays.teamId,
        isScoring: plays.isScoring,
      })
      .from(plays)
      .innerJoin(games, eq(games.id, plays.gameId))
      .where(and(eq(plays.gameId, gameId), eq(games.seasonId, seasonId)))
      // Plays are saved in game order; the clock text ("9:59" < "14:37") cannot sort them
      .orderBy(plays.sequence)
  );
}
