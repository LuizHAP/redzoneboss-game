import { gameSettings, seasons } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq, desc, isNull } from 'drizzle-orm';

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
 * docs/archive/BACKLOG.md).
 */
export async function resolveCurrentSeasonId(
  db: Database,
  explicitSeasonId?: string | undefined
): Promise<string | null> {
  if (typeof explicitSeasonId === 'string' && explicitSeasonId.length > 0) {
    return explicitSeasonId;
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

  // A career's season is never "the current one": careers name their own.
  const latestSeason = await db
    .select()
    .from(seasons)
    .where(isNull(seasons.careerId))
    .orderBy(desc(seasons.year))
    .limit(1);
  return latestSeason[0]?.id ?? null;
}
