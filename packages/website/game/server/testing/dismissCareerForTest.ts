import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { recordWeekJob } from '@endzone/league/services/job/recordWeekJob';
import { and, eq, lte } from 'drizzle-orm';

import type { TeamPlayer } from '@game/server/session/types';

const LAST_REGULAR_WEEK = 16;

export async function loseEveryGameForTest(db: Database, player: TeamPlayer): Promise<void> {
  const { seasonId } = player.career;
  const regular = and(eq(games.seasonId, seasonId), lte(games.week, LAST_REGULAR_WEEK));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 20, awayScore: 17 })
    .where(and(regular, eq(games.status, 'scheduled')));
  await db
    .update(games)
    .set({ homeScore: 10, awayScore: 30 })
    .where(and(regular, eq(games.homeTeamId, player.teamId)));
  await db
    .update(games)
    .set({ homeScore: 30, awayScore: 10 })
    .where(and(regular, eq(games.awayTeamId, player.teamId)));
}

// The career's team loses every game, so the streak rule dismisses its coach a few weeks in.
export async function dismissCareerForTest(db: Database, player: TeamPlayer): Promise<void> {
  const { seasonId } = player.career;
  await loseEveryGameForTest(db, player);
  for (let week = 1; week <= LAST_REGULAR_WEEK; week += 1) {
    if ((await recordWeekJob(db, seasonId, week)).dismissal !== null) return;
  }
  throw new Error('The coach was never dismissed.');
}
