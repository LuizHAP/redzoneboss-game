import 'server-only';

import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';

import type { ProspectInput } from '@admin/lib/prospects/types';

interface StoreOptions {
  round: string | null;
  source: 'paste' | 'bot';
  addedBy: string | null;
}

/**
 * Stores the new accounts with their first status. A handle or link stored meanwhile by another
 * round is skipped by the database, so a race never doubles one; returns the handles stored.
 */
export async function storeProspects(
  db: Database,
  prospects: ProspectInput[],
  { round, source, addedBy }: StoreOptions
): Promise<string[]> {
  if (prospects.length === 0) return [];
  return db.transaction(async (tx) => {
    const stored = await tx
      .insert(partnerProspects)
      .values(
        prospects.map(({ lastPost, ...prospect }) => ({
          ...prospect,
          lastPostOn: lastPost,
          round,
          source,
          addedBy,
        }))
      )
      .onConflictDoNothing()
      .returning({ id: partnerProspects.id, handle: partnerProspects.handle });
    if (stored.length > 0) {
      await tx.insert(partnerProspectStatusChanges).values(
        stored.map(({ id }) => ({
          prospectId: id,
          status: 'new' as const,
          source: source === 'bot' ? ('bot' as const) : ('admin' as const),
          changedBy: addedBy,
        }))
      );
    }
    return stored.map(({ handle }) => handle);
  });
}
