import { plays } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { asc, inArray } from 'drizzle-orm';

import type { PlayerGameLine } from '../../domains/news/types';
import {
  isPassPlayType,
  updatePlayerStatsFromPlay,
  updateReceiverStatsFromPlay,
} from '../../services/stats/statsCalculators';

type StatsMap = Parameters<typeof updatePlayerStatsFromPlay>[0];

// A game's player lines, counted from its saved plays the way the season totals are.
export async function loadPlayerLines(db: Database, gameIds: string[]): Promise<PlayerGameLine[]> {
  if (gameIds.length === 0) return [];
  const rows = await db
    .select()
    .from(plays)
    .where(inArray(plays.gameId, gameIds))
    .orderBy(asc(plays.sequence));

  const lines: PlayerGameLine[] = [];
  for (const gameId of gameIds) {
    const stats: StatsMap = new Map();
    const teamOf = new Map<string, string>();
    for (const play of rows.filter((row) => row.gameId === gameId)) {
      if (play.result === 'penalty') continue;
      if (play.playerId != null) {
        updatePlayerStatsFromPlay(stats, play.playerId, play);
        teamOf.set(play.playerId, play.teamId);
      }
      if (isPassPlayType(play.playType) && play.secondaryPlayerId != null) {
        updateReceiverStatsFromPlay(stats, play.secondaryPlayerId, play);
        teamOf.set(play.secondaryPlayerId, play.teamId);
      }
    }
    for (const [playerId, line] of stats) {
      lines.push({
        gameId,
        playerId,
        teamId: teamOf.get(playerId) ?? '',
        passingYards: line.passingYards ?? 0,
        rushingYards: line.rushingYards ?? 0,
        receivingYards: line.receivingYards ?? 0,
        touchdowns: (line.rushingTouchdowns ?? 0) + (line.receivingTouchdowns ?? 0),
      });
    }
  }
  return lines;
}
