import type { Database } from '@endzone/database/types';

import { recalculateSeason } from '../../domains/season/recalculateSeason/recalculateSeason';
import { createSeasonRecordStore } from '../../domains/season/recordGameResult/drizzleSeasonStores';

/**
 * Recalculates season team stats based on completed games.
 * Useful for repairing standings when simulations didn't persist properly.
 *
 * Delegates to the season domain so incremental and full-recalc records share
 * the SAME math ({@link recalculateSeason} → `computeTeamRecordDeltas`) as the
 * per-game path.
 */
export async function recalculateSeasonStats(seasonId: string, db: Database): Promise<void> {
  await recalculateSeason({ recordStore: createSeasonRecordStore(db) }, seasonId);
}
