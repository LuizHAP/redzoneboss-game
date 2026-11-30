import 'server-only';

import { ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import type { IdeaStatus } from '@endzone/shared/types/ideas';
import { and, eq, inArray, sql } from 'drizzle-orm';

type Outcome = { ok: boolean };

// Each rule is the where clause, so the change is one statement and a stale page (two admins) is
// refused instead of overwriting.
export async function approveIdea(
  db: Database,
  { id, adminId }: { id: string; adminId: string }
): Promise<Outcome> {
  const changed = await db
    .update(ideas)
    .set({
      moderation: 'approved',
      declineReason: null,
      reviewedBy: adminId,
      reviewedAt: sql`now()`,
    })
    .where(and(eq(ideas.id, id), inArray(ideas.moderation, ['pending', 'declined'])))
    .returning({ id: ideas.id });
  return { ok: changed.length > 0 };
}

export async function declineIdea(
  db: Database,
  { id, adminId, reason }: { id: string; adminId: string; reason: string }
): Promise<Outcome> {
  const changed = await db
    .update(ideas)
    .set({
      moderation: 'declined',
      declineReason: reason,
      reviewedBy: adminId,
      reviewedAt: sql`now()`,
    })
    .where(and(eq(ideas.id, id), inArray(ideas.moderation, ['pending', 'approved'])))
    .returning({ id: ideas.id });
  return { ok: changed.length > 0 };
}

export async function editIdeaTitle(
  db: Database,
  { id, title }: { id: string; title: string }
): Promise<Outcome> {
  const changed = await db
    .update(ideas)
    .set({ title })
    .where(eq(ideas.id, id))
    .returning({ id: ideas.id });
  return { ok: changed.length > 0 };
}

export async function setIdeaStatus(
  db: Database,
  { id, status }: { id: string; status: IdeaStatus }
): Promise<Outcome> {
  const changed = await db
    .update(ideas)
    .set({ status })
    .where(and(eq(ideas.id, id), eq(ideas.moderation, 'approved')))
    .returning({ id: ideas.id });
  return { ok: changed.length > 0 };
}
