import 'server-only';

import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, sql } from 'drizzle-orm';

import type { StatusChangeInput, StatusChangeOutcome } from './types';

/**
 * Sets a prospect's status, for the panel and the bot alike. The status and its time move only on
 * a real change, so of two equal requests at once only one records a change.
 */
export async function changeProspectStatus(
  db: Database,
  { prospect, status, note, author }: StatusChangeInput
): Promise<StatusChangeOutcome> {
  const which =
    'id' in prospect
      ? eq(partnerProspects.id, prospect.id)
      : eq(partnerProspects.handle, prospect.handle);
  return db.transaction(async (tx) => {
    const [changed] = await tx
      .update(partnerProspects)
      .set({ status, statusAt: sql`now()` })
      .where(and(which, ne(partnerProspects.status, status)))
      .returning({
        id: partnerProspects.id,
        handle: partnerProspects.handle,
        statusAt: partnerProspects.statusAt,
      });
    if (changed === undefined) {
      const [current] = await tx
        .select({
          handle: partnerProspects.handle,
          status: partnerProspects.status,
          statusAt: partnerProspects.statusAt,
        })
        .from(partnerProspects)
        .where(which);
      if (current === undefined) return { ok: false, error: 'not_found' };
      return {
        ok: true,
        changed: false,
        handle: current.handle,
        status: current.status,
        statusAt: current.statusAt.toISOString(),
      };
    }
    await tx.insert(partnerProspectStatusChanges).values({
      prospectId: changed.id,
      status,
      source: author.source,
      changedBy: author.source === 'admin' ? author.userId : null,
      note,
    });
    return {
      ok: true,
      changed: true,
      handle: changed.handle,
      status,
      statusAt: changed.statusAt.toISOString(),
    };
  });
}
