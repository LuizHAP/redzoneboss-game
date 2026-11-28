import type { Database } from '@endzone/database/types';

import { deleteOwnedSeasonCard } from '../../repositories/seasonCard/seasonCardRows';

// The creation rows stay: the daily limit counts cards made, deleted or not.
export function deleteSeasonCard(db: Database, cardId: string, userId: string): Promise<boolean> {
  return deleteOwnedSeasonCard(db, cardId, userId);
}
