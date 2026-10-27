import 'server-only';

import { teamStats } from '@endzone/database/schema/seasons';
import { and, eq } from 'drizzle-orm';

import { getDatabase } from '@game/server/db/database';

// Read after the advance closed the round, so a team that just lost it already has its finish.
// Answers null when the read fails: the week already moved on, and an analytics read must not turn
// that into an error.
export async function outOfThePlayoffs(seasonId: string, teamId: string): Promise<boolean | null> {
  try {
    const [own] = await getDatabase()
      .select({ seed: teamStats.playoffSeed, finish: teamStats.playoffFinish })
      .from(teamStats)
      .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, teamId)))
      .limit(1);
    if (own === undefined) return null;
    return own.seed === null || (own.finish !== null && own.finish !== 'champion');
  } catch (error) {
    console.error('[analytics] playoff standing not read:', error);
    return null;
  }
}
