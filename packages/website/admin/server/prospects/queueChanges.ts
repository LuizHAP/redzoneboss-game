import 'server-only';

import { partnerProspectContacts } from '@endzone/database/schema/partnerProspectContacts';
import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';

import { changeProspectStatus } from './changeProspectStatus';

export type QueueOutcome = { ok: true } | { ok: false; error: 'not_found' | 'not_allowed' };

const APPROVABLE = ['new', 'qualified'];
const CONTACTABLE = ['approved', 'contacted', 'follow_up', 'replied'];

async function readOne(db: Database, id: string) {
  const [row] = await db
    .select({
      id: partnerProspects.id,
      channel: partnerProspects.channel,
      status: partnerProspects.status,
      dm: partnerProspects.dm,
    })
    .from(partnerProspects)
    .where(eq(partnerProspects.id, id));
  return row;
}

/** Approves a prospect that is new or qualified, so its message may be sent by hand. */
export async function approveProspect(
  db: Database,
  { id, adminId }: { id: string; adminId: string }
): Promise<QueueOutcome> {
  const prospect = await readOne(db, id);
  if (prospect === undefined) return { ok: false, error: 'not_found' };
  if (!APPROVABLE.includes(prospect.status)) return { ok: false, error: 'not_allowed' };
  await changeProspectStatus(db, {
    prospect: { id },
    status: 'approved',
    note: null,
    author: { source: 'admin', userId: adminId },
  });
  return { ok: true };
}

/** Sets the prospect's message, empty text meaning none. */
export async function saveProspectDraft(
  db: Database,
  { id, dm }: { id: string; dm: string }
): Promise<QueueOutcome> {
  const text = dm.trim();
  const saved = await db
    .update(partnerProspects)
    .set({ dm: text === '' ? null : text })
    .where(eq(partnerProspects.id, id))
    .returning({ id: partnerProspects.id });
  return saved.length === 0 ? { ok: false, error: 'not_found' } : { ok: true };
}

/** Drops a prospect from the queue with the reason, as declined. Nothing is sent. */
export async function discardProspect(
  db: Database,
  { id, reason, adminId }: { id: string; reason: string; adminId: string }
): Promise<QueueOutcome> {
  const prospect = await readOne(db, id);
  if (prospect === undefined) return { ok: false, error: 'not_found' };
  if (prospect.status === 'do_not_contact') return { ok: false, error: 'not_allowed' };
  await changeProspectStatus(db, {
    prospect: { id },
    status: 'declined',
    note: `Descartado: ${reason}`.slice(0, 500),
    author: { source: 'admin', userId: adminId },
  });
  return { ok: true };
}

/** Records that the owner sent the message by hand: the history, the date and the status. */
export async function markProspectContacted(
  db: Database,
  { id, adminId }: { id: string; adminId: string }
): Promise<QueueOutcome> {
  const prospect = await readOne(db, id);
  if (prospect === undefined) return { ok: false, error: 'not_found' };
  if (!CONTACTABLE.includes(prospect.status)) return { ok: false, error: 'not_allowed' };
  await db.transaction(async (tx) => {
    await tx.insert(partnerProspectContacts).values({
      prospectId: id,
      channel: prospect.channel,
      message: prospect.dm,
      markedBy: adminId,
    });
    await tx
      .update(partnerProspects)
      .set({ lastContactAt: sql`now()` })
      .where(eq(partnerProspects.id, id));
  });
  await changeProspectStatus(db, {
    prospect: { id },
    status: 'contacted',
    note: null,
    author: { source: 'admin', userId: adminId },
  });
  return { ok: true };
}

/**
 * Erases a prospect's personal data on request and keeps only the handle, the link key and a
 * "do not contact" status, so nobody writes to them again. The contact dates stay, without text.
 */
export async function eraseProspect(
  db: Database,
  { id, adminId }: { id: string; adminId: string }
): Promise<QueueOutcome> {
  const prospect = await readOne(db, id);
  if (prospect === undefined) return { ok: false, error: 'not_found' };
  await db.transaction(async (tx) => {
    await tx
      .update(partnerProspects)
      .set({
        name: sql`${partnerProspects.handle}`,
        url: null,
        sourceUrl: null,
        why: null,
        notes: null,
        dm: null,
        followUp: null,
        engagement: null,
        followers: null,
        ref: null,
        addedBy: null,
      })
      .where(eq(partnerProspects.id, id));
    await tx
      .update(partnerProspectContacts)
      .set({ message: null, markedBy: null })
      .where(eq(partnerProspectContacts.prospectId, id));
    await tx
      .update(partnerProspectStatusChanges)
      .set({ note: null, changedBy: null })
      .where(eq(partnerProspectStatusChanges.prospectId, id));
  });
  await changeProspectStatus(db, {
    prospect: { id },
    status: 'do_not_contact',
    note: 'Dados apagados a pedido',
    author: { source: 'admin', userId: adminId },
  });
  return { ok: true };
}
