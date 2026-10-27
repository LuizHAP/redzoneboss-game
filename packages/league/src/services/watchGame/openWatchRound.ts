import { games } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, eq, or } from 'drizzle-orm';

import { roundState } from './roundState';
import type { OpenedRound, WatchAdvance } from './types';
import type { WeekGamePlayer } from '../backgroundGameSimulation/decideWeekGames/types';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';
import { decideRoundGames } from '../season/decideRoundGames/decideRoundGames';

export interface OpenWatchRoundRequest {
  seasonId: string;
  week: number;
  teamId: string;
}

async function teamPlaysIn(db: Database, seasonId: string, week: number, teamId: string) {
  const [own] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .limit(1);
  return own !== undefined;
}

/**
 * The round to watch: this week's, decided if it was still to be played, or, once every game of it
 * is over, the next one after advancing the season.
 */
export async function openWatchRound(
  db: Database,
  { seasonId, week, teamId }: OpenWatchRoundRequest,
  player: WeekGamePlayer
): Promise<OpenedRound> {
  const statuses = await db
    .select({ status: games.status })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
  let current = week;
  let advance: WatchAdvance | null = null;
  if (statuses.length > 0 && statuses.every((game) => game.status === 'completed')) {
    const next = await advanceSeasonWeek(db, { seasonId, week, weekPlayer: player });
    advance = { currentWeek: next.currentWeek, transition: next.transition };
    if (next.status === 'completed') return { kind: 'seasonComplete', advance };
    current = next.currentWeek;
    if (await teamPlaysIn(db, seasonId, current, teamId)) return { kind: 'teamPlays', advance };
  }
  await decideRoundGames(db, { seasonId, week: current }, player);
  const round = await roundState(db, { seasonId, week: current }, 0);
  return { kind: 'round', round, advance };
}
