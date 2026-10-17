import { gameSettings, seasons } from '@endzone/database/schema/schema';
import { eq, desc } from 'drizzle-orm';

import { getDatabase } from '@/db/connection';

/**
 * Resolve which season an action should operate on.
 *
 * An explicit id wins, otherwise prefer the season pinned in
 * `game_settings.currentSeasonId`, and only fall back to the most recent
 * season by `year` as a last resort. `year` is not a reliable "latest"
 * signal — automated validation/test runs create many throwaway seasons
 * with large pseudo-random `year` values, so falling back to it directly
 * (skipping the game_settings pin) silently operates on an unrelated
 * season instead of the one the app is actually showing (see
 * docs/BACKLOG.md).
 */
export async function resolveCurrentSeasonId(
  explicitSeasonId?: string | undefined
): Promise<string | null> {
  if (typeof explicitSeasonId === 'string' && explicitSeasonId.length > 0) {
    return explicitSeasonId;
  }

  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  const settings = await db
    .select()
    .from(gameSettings)
    .where(eq(gameSettings.id, 'default'))
    .limit(1);

  const pinnedSeasonId = settings[0]?.currentSeasonId;
  if (typeof pinnedSeasonId === 'string' && pinnedSeasonId.length > 0) {
    return pinnedSeasonId;
  }

  const latestSeason = await db.select().from(seasons).orderBy(desc(seasons.year)).limit(1);
  return latestSeason[0]?.id ?? null;
}
