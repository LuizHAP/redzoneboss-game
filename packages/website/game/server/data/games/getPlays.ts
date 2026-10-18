import 'server-only';

import { plays } from '@endzone/database/schema/games';
import { eq } from 'drizzle-orm';

import type { GamePlay } from './types';

import { getDatabase } from '@game/server/db/database';

export async function getPlays(gameId: string): Promise<GamePlay[]> {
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
      .where(eq(plays.gameId, gameId))
      // Plays are saved in game order; the clock text ("9:59" < "14:37") cannot sort them
      .orderBy(plays.sequence)
  );
}
