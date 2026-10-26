import { games } from '@endzone/database/schema/games';
import { seasons, type Season } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound, SeasonTransition } from '@endzone/shared/types/season';
import { nextRound } from '@endzone/shared/utils/playoffWeeks';
import { and, eq } from 'drizzle-orm';

import { insertRound } from './insertRound';
import { recordFinishes } from './recordFinishes';
import { byeTeams, roundResults, seededSurvivors } from './roundResults';
import { nextRoundPairings } from '../../../domains/playoffs/nextRoundPairings/nextRoundPairings';

async function hasRound(tx: Database, seasonId: string, round: PlayoffRound): Promise<boolean> {
  const rows = await tx
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.playoffRound, round)))
    .limit(1);
  return rows.length > 0;
}

// Records who went out and schedules the next round, or crowns the champion after the Super Bowl.
// Returns null when the round was already closed.
export async function closePlayoffRound(
  tx: Database,
  season: Season,
  round: PlayoffRound
): Promise<SeasonTransition> {
  const next = nextRound(round);
  if (next === null ? season.status === 'completed' : await hasRound(tx, season.id, next)) {
    return null;
  }

  const results = await roundResults(tx, season.id, round);
  if (results.winners.length === 0) throw new Error(`Playoff round ${round} has no games to close`);
  await recordFinishes(tx, season.id, results.losers, round);

  if (next === null) {
    await recordFinishes(tx, season.id, results.winners, 'champion');
    await tx
      .update(seasons)
      .set({ status: 'completed', endDate: results.lastDate, updatedAt: new Date().toISOString() })
      .where(eq(seasons.id, season.id));
    return 'season_completed';
  }

  const alive =
    round === 'wild_card'
      ? [...results.winners, ...(await byeTeams(tx, season.id))]
      : results.winners;
  const survivors = await seededSurvivors(tx, season.id, alive);
  const week = await insertRound(tx, season, next, nextRoundPairings(next, survivors));
  await tx
    .update(seasons)
    .set({ currentWeek: week, updatedAt: new Date().toISOString() })
    .where(eq(seasons.id, season.id));
  return 'round_scheduled';
}
