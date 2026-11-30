import 'server-only';

import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

import { isUniqueViolation } from './isUniqueViolation';
import { readTakenRefs } from './readTakenRefs';

import { prospectRefFromHandle } from '@admin/lib/prospects/prospectRef';

export type AssignRefOutcome =
  | { ok: true; ref: string }
  | { ok: false; error: 'not_found' | 'not_allowed' };

async function readOne(db: Database, id: string) {
  const [row] = await db
    .select({
      handle: partnerProspects.handle,
      channel: partnerProspects.channel,
      status: partnerProspects.status,
      ref: partnerProspects.ref,
    })
    .from(partnerProspects)
    .where(eq(partnerProspects.id, id));
  return row;
}

async function storeIfEmpty(db: Database, id: string, ref: string) {
  const [stored] = await db
    .update(partnerProspects)
    .set({ ref })
    .where(and(eq(partnerProspects.id, id), isNull(partnerProspects.ref)))
    .returning({ ref: partnerProspects.ref });
  return stored?.ref ?? null;
}

/**
 * Gives an approved prospect off X its partner link key, once. Asking again, or twice at the same
 * time, answers the key already stored.
 */
export async function assignProspectRef(
  db: Database,
  { id }: { id: string },
  readTaken: (db: Database) => Promise<ReadonlySet<string>> = readTakenRefs
): Promise<AssignRefOutcome> {
  const prospect = await readOne(db, id);
  if (prospect === undefined) return { ok: false, error: 'not_found' };
  if (prospect.status !== 'approved' || prospect.channel === 'x') {
    return { ok: false, error: 'not_allowed' };
  }
  if (prospect.ref !== null) return { ok: true, ref: prospect.ref };

  for (let attempt = 0; ; attempt += 1) {
    const candidate = prospectRefFromHandle(prospect.handle, prospect.channel, await readTaken(db));
    try {
      const stored = await storeIfEmpty(db, id, candidate);
      if (stored !== null) return { ok: true, ref: stored };
      const current = await readOne(db, id);
      if (current?.ref != null) return { ok: true, ref: current.ref };
      return { ok: false, error: 'not_found' };
    } catch (error) {
      if (attempt > 0 || !isUniqueViolation(error)) throw error;
    }
  }
}
